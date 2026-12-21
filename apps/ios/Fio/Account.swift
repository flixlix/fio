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

    func sendCode(to email: String) async {
        let address = email.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
        guard address.contains("@"), address.contains(".") else {
            problem = "Type your email address."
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
            let session = try await api.signIn(email: email, code: digits)
            SessionKeychain.write(session)
            self.session = session
            step = .email
            if let synced {
                await synced.flush()
            } else {
                let synced = SyncedSiteRepository(api: api, directory: accountDirectory)
                self.synced = synced
                let report = try await SiteAdoption.adopt(from: local, into: api)
                notice = Self.describe(report)
            }
            await model.use(repository)
            await refresh(model: model)
        }
    }

    func refresh(model: AppModel) async {
        guard let synced else { return }
        await synced.flush()
        await model.reloadSites()
        status = await synced.status()
        if status.signedOut { problem = "Your sign-in has ended. Sign in again to keep syncing." }
    }

    func signOut(model: AppModel) async {
        if let synced { await synced.flush() }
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
                step = .email
                problem = "To delete your account, sign in again first."
                return
            }
        }
        if deleted { await leave(model: model) }
        return deleted
    }

    private func leave(model: AppModel) async {
        try? await synced?.forget()
        SessionKeychain.delete()
        synced = nil
        session = nil
        status = SyncStatus()
        step = .email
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

    static func describe(_ report: AdoptReport) -> String? {
        if report.offline { return "fio couldn’t reach your account. Sites on this phone stay here for now." }
        let moved = report.sites.filter { $0.outcome != .kept }.count
        switch moved {
        case 0: return nil
        case 1: return "Your site on this phone is now in your account."
        default: return "Your \(moved) sites on this phone are now in your account."
        }
    }
}
