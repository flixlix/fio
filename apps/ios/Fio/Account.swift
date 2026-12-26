import FioKit
import Foundation
import Observation

enum SignInStep: Equatable {
    case email
    case code(String)
}

@MainActor
@Observable
final class Account {
    static let shared = Account()

    private(set) var session: AuthSession?
    private(set) var status = SyncStatus()
    var step = SignInStep.email
    var isWorking = false
    var problem: String?
    var notice: String?
    var isShowing = false
    private(set) var needsSignIn = false
    private(set) var methods = SignInMethods()
    private var isAdopting = false

    let api: FioAPI
    let local: FileSiteRepository
    private let accountDirectory: URL
    private(set) var synced: SyncedSiteRepository?

    init(
        api: FioAPI = FioAPI(token: { SessionKeychain.read()?.token }),
        directory: URL = URL.applicationSupportDirectory.appending(path: "fio")
    ) {
        self.api = api
        local = FileSiteRepository(directory: directory.appending(path: "local"))
        accountDirectory = directory.appending(path: "account")
        session = SessionKeychain.read()
        if session != nil { synced = SyncedSiteRepository(api: api, directory: accountDirectory) }
    }

    var repository: any SiteRepository { synced ?? local }

    var isSignedIn: Bool { session != nil }

    var canRead: Bool { true }

    func sendCode(to email: String) async {
        let address = email.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard address.contains("@"), address.contains(".") else {
            problem = "Type your email address."
            return
        }
        if let session, session.email.lowercased() != address {
            problem = Self.otherAccount(than: session)
            return
        }
        await working {
            try await api.sendCode(to: address)
            step = .code(address)
        }
    }

    func verify(_ code: String, model: AppModel) async {
        guard case .code(let email) = step else { return }
        let digits = code.filter(\.isNumber)
        await working {
            await open(try await api.signIn(email: email, code: digits), model: model)
        }
    }

    func loadMethods() async {
        guard let methods = try? await api.signInMethods() else { return }
        self.methods = methods
    }

    func signIn(model: AppModel, with provider: (FioAPI) async throws -> AuthSession) async {
        await working {
            do {
                let new = try await provider(api)
                if let session, session.email.lowercased() != new.email.lowercased() {
                    await api.end(new)
                    problem = Self.otherAccount(than: session)
                    return
                }
                await open(new, model: model)
            } catch FioAPIError.server(_, let code, _) where code == FioAPI.linkRefused {
                problem =
                    "This email already has an account. Sign in with a code once. After that, you can sign in this way too."
            } catch FioAPIError.offline {
                throw FioAPIError.offline
            } catch {
                problem = Self.socialProblem
            }
        }
    }

    private func open(_ session: AuthSession, model: AppModel) async {
        SessionKeychain.write(session)
        self.session = session
        step = .email
        needsSignIn = false
        if synced == nil {
            synced = SyncedSiteRepository(api: api, directory: accountDirectory)
            await adoptLocalSites()
            await model.join(repository)
        }
        await refresh(model: model)
    }

    func refresh(model: AppModel) async {
        guard let synced else { return }
        await adoptLocalSites()
        await synced.flush()
        await model.reloadSites()
        status = await synced.status()
        if status.signedOut {
            needsSignIn = true
            problem = "Your sign-in has ended. Sign in again to keep syncing."
        }
    }

    func read(_ photos: [PanelPhoto]) async throws -> PanelReading {
        try await Task.sleep(for: .seconds(3))
        guard let url = Bundle.main.url(forResource: "persona-reading", withExtension: "json") else {
            throw CancellationError()
        }
        return try JSONDecoder().decode(PanelReading.self, from: Data(contentsOf: url))
    }

    func unsyncedSites() async -> Int {
        guard let synced else { return 0 }
        await synced.flush()
        status = await synced.status()
        return status.waiting
    }

    func signOut(model: AppModel) async {
        try? await api.signOut()
        await leave(model: model)
    }

    func deleteAccount(model: AppModel) async -> Bool {
        var deleted = false
        await working {
            do {
                try await api.deleteAccount()
                deleted = true
            } catch FioAPIError.server(_, let code, _) where code == "SESSION_EXPIRED" {
                needsSignIn = true
                problem = "To delete your account, sign in again first."
                return
            }
        }
        if deleted { await leave(model: model) }
        return deleted
    }

    private func adoptLocalSites() async {
        guard !isAdopting else { return }
        isAdopting = true
        defer { isAdopting = false }
        guard let report = try? await SiteAdoption.adopt(from: local, into: api) else { return }
        if let text = Self.describe(report) { notice = text }
    }

    private func leave(model: AppModel) async {
        try? await synced?.forget()
        model.forgetLabelLinks()
        SessionKeychain.delete()
        synced = nil
        session = nil
        status = SyncStatus()
        step = .email
        needsSignIn = false
        problem = nil
        notice = nil
        await model.use(local)
    }

    private func working(_ action: () async throws -> Void) async {
        isWorking = true
        problem = nil
        defer { isWorking = false }
        do {
            try await action()
        } catch FioAPIError.server(_, let code, _) where code == "INVALID_OTP" || code == "OTP_EXPIRED" {
            problem = "That code didn’t work. Check the latest email from fio, or send a new code."
        } catch FioAPIError.server(let status, _, _) where status == FioAPIError.notFound {
            problem = "Signing in from the app isn’t available yet. Try again later."
        } catch FioAPIError.server(_, let code, _) where code == "TOO_MANY_ATTEMPTS" {
            problem = "Too many tries. Send a new code."
        } catch {
            problem = error.localizedDescription
        }
    }

    static let socialProblem = "That didn’t work. Try again, or use a code by email."

    private static func otherAccount(than session: AuthSession) -> String {
        "This phone is signed in as \(session.email). Sign out first to use another account."
    }

    static func describe(_ report: AdoptReport) -> String? {
        if report.offline {
            return "fio couldn’t reach your account. Homes on this phone move there once you’re back online."
        }
        if report.sites.contains(.kept) {
            return "Some homes couldn’t move to your account. They’re still on this phone and show when you sign out."
        }
        let moved = report.sites.filter { $0 != .kept }.count
        switch moved {
        case 0: return nil
        case 1: return "Your home on this phone is now in your account."
        default: return "Your \(moved) homes on this phone are now in your account."
        }
    }
}
