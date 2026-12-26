import Foundation

#if canImport(FoundationNetworking)
    import FoundationNetworking
#endif

public struct SignInMethods: Decodable, Equatable, Sendable {
    public var googleIosClientId: String?
    public var appleOnIos: Bool

    public init(googleIosClientId: String? = nil, appleOnIos: Bool = false) {
        self.googleIosClientId = googleIosClientId
        self.appleOnIos = appleOnIos
    }
}

public struct AppleCredential: Sendable {
    let idToken: String
    let nonce: String
    let firstName: String?
    let lastName: String?

    public init(idToken: String, nonce: String, firstName: String?, lastName: String?) {
        self.idToken = idToken
        self.nonce = nonce
        self.firstName = firstName
        self.lastName = lastName
    }
}

extension FioAPI {
    public func signInMethods() async throws -> SignInMethods {
        let (data, _) = try await call("GET", "/api/sign-in-methods")
        return try JSONDecoder().decode(SignInMethods.self, from: data)
    }

    public func signIn(google: GoogleSignIn, callback: URL) async throws -> AuthSession {
        let code = try google.code(from: callback)
        var request = URLRequest(url: GoogleSignIn.tokenEndpoint)
        request.httpMethod = "POST"
        request.httpBody = google.tokenForm(code: code)
        request.setValue("application/x-www-form-urlencoded", forHTTPHeaderField: "content-type")
        let data: Data
        let response: HTTPURLResponse
        do {
            (data, response) = try await transport.send(request)
        } catch {
            throw FioAPIError.offline
        }
        guard response.statusCode == 200 else { throw GoogleSignIn.Failure.unexpectedAnswer }
        let token = try JSONDecoder().decode(GoogleTokens.self, from: data).idToken
        return try await signIn(SocialBody(provider: "google", idToken: .init(token: token, nonce: google.nonce)))
    }

    public func signIn(apple: AppleCredential) async throws -> AuthSession {
        let name = SocialBody.Name(firstName: apple.firstName, lastName: apple.lastName)
        let idToken = SocialBody.IDToken(token: apple.idToken, nonce: apple.nonce, user: .init(name: name))
        return try await signIn(SocialBody(provider: "apple", idToken: idToken))
    }

    public func end(_ session: AuthSession) async {
        let other = FioAPI(baseURL: baseURL, transport: transport, token: { session.token })
        try? await other.signOut()
    }

    private func signIn(_ body: SocialBody) async throws -> AuthSession {
        let (data, response) = try await call("POST", "/api/auth/sign-in/social", body: body)
        return try session(from: data, response)
    }
}

private struct GoogleTokens: Decodable {
    enum CodingKeys: String, CodingKey {
        case idToken = "id_token"
    }

    var idToken: String
}

private struct SocialBody: Encodable {
    struct Name: Encodable {
        var firstName: String?
        var lastName: String?
    }

    struct User: Encodable {
        var name: Name
    }

    struct IDToken: Encodable {
        var token: String
        var nonce: String
        var user: User?
    }

    var provider: String
    var idToken: IDToken
}
