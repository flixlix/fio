import Foundation

#if canImport(FoundationNetworking)
    import FoundationNetworking
#endif

public enum FioAPIError: Error, Equatable, Sendable {
    case offline
    case signedOut
    case server(status: Int, code: String?, message: String)

    public static let notFound = 404
    public static let conflict = 409
    static let tooManyRequests = 429
    static let unavailable = 503
}

extension FioAPIError: LocalizedError {
    public var errorDescription: String? {
        switch self {
        case .offline: "fio can’t be reached right now."
        case .signedOut: "You’re signed out."
        case .server(_, _, let message): message
        }
    }
}

public struct AuthSession: Codable, Hashable, Sendable {
    public var token: String
    public var email: String
    public var name: String

    public init(token: String, email: String, name: String) {
        self.token = token
        self.email = email
        self.name = name
    }
}

public struct FioAPI: Sendable {
    public static let production = URL(string: "https://\(DeepLink.universalHost)")!

    static let photoTimeout: TimeInterval = 200
    private static let translationTimeout: TimeInterval = 130
    private static let usualTimeout: TimeInterval = 20
    public static let linkRefused = "OAUTH_LINK_ERROR"

    let baseURL: URL
    let transport: any HTTPTransport
    let token: @Sendable () async -> String?

    public init(
        baseURL: URL = FioAPI.production,
        transport: any HTTPTransport = URLSessionTransport(),
        token: @escaping @Sendable () async -> String? = { nil }
    ) {
        self.baseURL = baseURL
        self.transport = transport
        self.token = token
    }

    public func sendCode(to email: String) async throws {
        _ = try await call(
            "POST", "/api/auth/email-otp/send-verification-otp", body: ["email": email, "type": "sign-in"])
    }

    public func signIn(email: String, code: String) async throws -> AuthSession {
        let (data, response) = try await call(
            "POST", "/api/auth/sign-in/email-otp", body: ["email": email, "otp": code])
        return try session(from: data, response)
    }

    func session(from data: Data, _ response: HTTPURLResponse) throws -> AuthSession {
        let body = try JSONDecoder().decode(SignInBody.self, from: data)
        let token = response.value(forHTTPHeaderField: "set-auth-token") ?? body.token
        return AuthSession(token: token, email: body.user.email, name: body.user.name)
    }

    public func signOut() async throws {
        _ = try await call("POST", "/api/auth/sign-out", body: [String: String]())
    }

    public func deleteAccount() async throws {
        _ = try await call("POST", "/api/auth/delete-user", body: [String: String]())
    }

    public func listSites() async throws -> [SiteSummary] {
        let (data, _) = try await call("GET", "/api/v1/sites")
        return try JSONDecoder().decode([SiteSummary].self, from: data)
    }

    public func getSite(_ id: SiteID) async throws -> Site? {
        do {
            let (data, _) = try await call("GET", "/api/v1/sites/\(escape(id))")
            return try JSONDecoder().decode(Site.self, from: data)
        } catch FioAPIError.server(let status, _, _) where status == FioAPIError.notFound {
            return nil
        }
    }

    public func createSite(_ site: Site) async throws -> Site {
        let (data, _) = try await call("POST", "/api/v1/sites", body: site)
        return try JSONDecoder().decode(Site.self, from: data)
    }

    public func replaceSite(_ site: Site) async throws -> Site {
        let (data, _) = try await call("PUT", "/api/v1/sites/\(escape(site.id))", body: site)
        return try JSONDecoder().decode(Site.self, from: data)
    }

    public func deleteSite(_ id: SiteID) async throws {
        _ = try await call("DELETE", "/api/v1/sites/\(escape(id))")
    }

    func listShareLinks(of site: SiteID) async throws -> [ShareLinkSummary] {
        let (data, _) = try await call("GET", "/api/v1/sites/\(escape(site))/share-links")
        return try JSONDecoder().decode([ShareLinkSummary].self, from: data)
    }

    func createShareLink(to site: SiteID, named name: String) async throws -> LabelLink {
        let (data, _) = try await call("POST", "/api/v1/sites/\(escape(site))/share-links", body: ["name": name])
        return try JSONDecoder().decode(LabelLink.self, from: data)
    }

    public func readPanel(_ photos: [PanelPhoto]) async throws -> PanelReading {
        let (data, _) = try await call(
            "POST", "/api/v1/panel-readings", data: JSONEncoder().encode(["photos": photos]),
            timeout: Self.photoTimeout)
        return try JSONDecoder().decode(PanelReading.self, from: data)
    }

    public func translate(_ labels: [String], to language: String) async throws -> [String: String] {
        let (data, _) = try await call(
            "POST", "/api/v1/label-translations",
            data: JSONEncoder().encode(LabelsToTranslate(language: language, labels: labels)),
            timeout: Self.translationTimeout)
        let translated = try JSONDecoder().decode(TranslatedLabels.self, from: data).labels
        return Dictionary(zip(labels, translated), uniquingKeysWith: { first, _ in first })
    }

    private func escape(_ id: SiteID) -> String {
        id.addingPercentEncoding(withAllowedCharacters: .alphanumerics.union(CharacterSet(charactersIn: "-_"))) ?? id
    }

    func call(_ method: String, _ path: String) async throws -> (Data, HTTPURLResponse) {
        try await call(method, path, data: nil)
    }

    func call(_ method: String, _ path: String, body: some Encodable) async throws -> (Data, HTTPURLResponse) {
        try await call(method, path, data: JSONEncoder().encode(body))
    }

    private func call(
        _ method: String, _ path: String, data: Data?, timeout: TimeInterval = usualTimeout
    ) async throws -> (Data, HTTPURLResponse) {
        guard let url = URL(string: path, relativeTo: baseURL) else { throw FioAPIError.offline }
        var request = URLRequest(url: url)
        request.httpMethod = method
        request.timeoutInterval = timeout
        request.setValue("application/json", forHTTPHeaderField: "accept")
        if let data {
            request.httpBody = data
            request.setValue("application/json", forHTTPHeaderField: "content-type")
        }
        if let token = await token() {
            request.setValue("Bearer \(token)", forHTTPHeaderField: "authorization")
        }
        let result: (Data, HTTPURLResponse)
        do {
            result = try await transport.send(request)
        } catch {
            throw FioAPIError.offline
        }
        try check(result)
        return result
    }

    private func check(_ result: (Data, HTTPURLResponse)) throws {
        let (data, response) = result
        let status = response.statusCode
        if (200..<300).contains(status) { return }
        let body = try? JSONDecoder().decode(ErrorBody.self, from: data)
        if status == 401, body?.code != Self.linkRefused { throw FioAPIError.signedOut }
        if status >= 500, status != FioAPIError.unavailable || body?.error == nil { throw FioAPIError.offline }
        let message = body?.error ?? body?.message ?? HTTPURLResponse.localizedString(forStatusCode: status)
        throw FioAPIError.server(status: status, code: body?.code, message: message)
    }
}

private struct LabelsToTranslate: Encodable {
    var language: String
    var labels: [String]
}

private struct TranslatedLabels: Decodable {
    var labels: [String]
}

private struct SignInBody: Decodable {
    struct User: Decodable {
        var email: String
        var name: String
    }

    var token: String
    var user: User
}

private struct ErrorBody: Decodable {
    var error: String?
    var message: String?
    var code: String?
}
