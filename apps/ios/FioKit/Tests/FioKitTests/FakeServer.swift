import Foundation

@testable import FioKit

#if canImport(FoundationNetworking)
    import FoundationNetworking
#endif

private struct SentPhoto: Decodable {
    var data: String
}

actor FakeServer: HTTPTransport {
    static let code = "123456"
    static let token = "signed-token"

    var sites: [SiteID: Site] = [:]
    var online = true
    var accepts = true
    var busy = false
    var codesSent: [String] = []
    var linkNames: [String] = []
    var revokedLinks: Set<String> = []
    var reading: (status: Int, body: String) = (200, "{}")
    var photosSent: [[String]] = []
    var translations: [String: String] = [:]
    var googleForm = ""
    var social: [String: Any] = [:]
    var refusesLink = false

    init(_ sites: [Site] = []) {
        self.sites = Dictionary(sites.map { ($0.id, $0) }, uniquingKeysWith: { _, last in last })
    }

    func setAccepts(_ value: Bool) { accepts = value }

    func revoke(_ link: String) { revokedLinks.insert(link) }

    func setReading(_ status: Int, _ body: String) { reading = (status, body) }

    func setTranslations(_ value: [String: String]) { translations = value }

    func refuseLink() { refusesLink = true }

    func socialToken() -> [String: String] {
        (social["idToken"] as? [String: Any] ?? [:]).compactMapValues { $0 as? String }
    }

    func setBusy(_ value: Bool) { busy = value }

    func setOnline(_ value: Bool) { online = value }

    func send(_ request: URLRequest) async throws -> (Data, HTTPURLResponse) {
        guard online else { throw URLError(.notConnectedToInternet) }
        let url = request.url!
        let parts = url.path.split(separator: "/").map(String.init)
        let method = request.httpMethod ?? "GET"
        if url.host == "oauth2.googleapis.com" {
            googleForm = String(data: request.httpBody ?? Data(), encoding: .utf8) ?? ""
            return reply(url, 200, ["id_token": "google-token"])
        }
        if url.path == "/api/sign-in-methods" {
            return reply(url, 200, ["google": true, "googleIosClientId": NSNull(), "apple": true, "appleOnIos": true])
        }
        if url.path == "/api/auth/sign-in/social" { return try socialSignIn(request, url) }
        if parts.starts(with: ["api", "auth"]) { return try auth(Array(parts.dropFirst(2)), request, url) }
        if busy { return reply(url, 429, ["error": "Too many requests"]) }
        guard accepts, request.value(forHTTPHeaderField: "authorization") == "Bearer \(Self.token)" else {
            return reply(url, 401, ["error": "Sign in first"])
        }
        if parts.last == "panel-readings" {
            let body = try JSONDecoder().decode([String: [SentPhoto]].self, from: request.httpBody ?? Data())
            photosSent.append(body["photos", default: []].map(\.data))
            return (Data(reading.body.utf8), response(url, reading.status))
        }
        if parts.last == "label-translations" {
            let body = try JSONSerialization.jsonObject(with: request.httpBody ?? Data()) as? [String: Any] ?? [:]
            guard body["language"] as? String == "en" else { return reply(url, 400, ["error": "Unknown language"]) }
            let labels = body["labels"] as? [String] ?? []
            return reply(url, 200, ["labels": labels.map { translations[$0] ?? $0 }])
        }
        return try sitesRoute(method, Array(parts.dropFirst(3)), request, url)
    }

    private func socialSignIn(_ request: URLRequest, _ url: URL) throws -> (Data, HTTPURLResponse) {
        social = try JSONSerialization.jsonObject(with: request.httpBody ?? Data()) as? [String: Any] ?? [:]
        if refusesLink {
            return reply(url, 401, ["code": "OAUTH_LINK_ERROR", "message": "account not linked"])
        }
        let user = ["email": "luca@fio.test", "name": "Luca"]
        return reply(url, 200, ["token": "raw", "user": user], headers: ["set-auth-token": Self.token])
    }

    private func auth(_ path: [String], _ request: URLRequest, _ url: URL) throws -> (Data, HTTPURLResponse) {
        let body =
            try JSONSerialization.jsonObject(with: request.httpBody ?? Data("{}".utf8)) as? [String: String] ?? [:]
        switch path.joined(separator: "/") {
        case "email-otp/send-verification-otp":
            codesSent.append(body["email"] ?? "")
            return reply(url, 200, ["success": true])
        case "sign-in/email-otp" where body["otp"] == Self.code:
            let user: [String: Any] = ["email": body["email"] ?? "", "name": ""]
            return reply(url, 200, ["token": "raw", "user": user], headers: ["set-auth-token": Self.token])
        case "sign-in/email-otp":
            return reply(url, 400, ["code": "INVALID_OTP", "message": "Invalid OTP"])
        default:
            return reply(url, 200, ["success": true])
        }
    }

    private func sitesRoute(_ method: String, _ path: [String], _ request: URLRequest, _ url: URL) throws
        -> (Data, HTTPURLResponse)
    {
        let id = path.first
        if let id, path.last == "share-links" { return try shareLinks(method, of: id, request, url) }
        switch (method, id) {
        case ("GET", nil):
            let list = sites.values.sorted { $0.updatedAt > $1.updatedAt }.map {
                ["id": $0.id, "name": $0.name, "version": $0.version, "updatedAt": $0.updatedAt, "role": "owner"]
            }
            return reply(url, 200, list)
        case ("GET", let id?):
            guard let site = sites[id] else { return reply(url, 404, ["error": "Site not found"]) }
            return (try JSONEncoder().encode(site), response(url, 200))
        case ("POST", nil):
            var site = try JSONDecoder().decode(Site.self, from: request.httpBody ?? Data())
            guard sites[site.id] == nil else { return reply(url, 409, ["error": "A site with this id already exists"]) }
            site.version = 1
            sites[site.id] = site
            return (try JSONEncoder().encode(site), response(url, 201))
        case ("PUT", let id?):
            guard let existing = sites[id] else { return reply(url, 404, ["error": "Site not found"]) }
            var site = try JSONDecoder().decode(Site.self, from: request.httpBody ?? Data())
            site.version = existing.version + 1
            sites[id] = site
            return (try JSONEncoder().encode(site), response(url, 200))
        case ("DELETE", let id?):
            guard sites.removeValue(forKey: id) != nil else { return reply(url, 404, ["error": "Site not found"]) }
            return (Data(), response(url, 204))
        default:
            return reply(url, 404, ["error": "Not found"])
        }
    }

    private func shareLinks(_ method: String, of site: SiteID, _ request: URLRequest, _ url: URL) throws
        -> (Data, HTTPURLResponse)
    {
        guard sites[site] != nil else { return reply(url, 404, ["error": "Site not found"]) }
        if method == "GET" {
            let list = linkNames.indices.map { index -> [String: Any] in
                let id = "share_\(index)"
                let revokedAt: Any = revokedLinks.contains(id) ? "2026-12-25T10:00:00.000Z" : NSNull()
                return ["id": id, "revokedAt": revokedAt, "expiresAt": NSNull()]
            }
            return reply(url, 200, list)
        }
        let body = try JSONDecoder().decode([String: String].self, from: request.httpBody ?? Data())
        linkNames.append(body["name"] ?? "")
        let id = "share_\(linkNames.count - 1)"
        return reply(url, 201, ["id": id, "url": "https://fio.test/s/token\(linkNames.count)"])
    }

    private func reply(_ url: URL, _ status: Int, _ body: Any, headers: [String: String] = [:]) -> (
        Data, HTTPURLResponse
    ) {
        let data = (try? JSONSerialization.data(withJSONObject: body)) ?? Data()
        return (data, response(url, status, headers: headers))
    }

    private func response(_ url: URL, _ status: Int, headers: [String: String] = [:]) -> HTTPURLResponse {
        HTTPURLResponse(url: url, statusCode: status, httpVersion: "HTTP/1.1", headerFields: headers)!
    }
}

func temporaryDirectory() -> URL {
    FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
}

func api(_ server: FakeServer, signedIn: Bool = true) -> FioAPI {
    FioAPI(
        baseURL: URL(string: "https://fio.test")!, transport: server,
        token: { signedIn ? FakeServer.token : nil })
}
