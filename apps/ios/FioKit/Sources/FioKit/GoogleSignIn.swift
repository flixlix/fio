import Foundation

public struct GoogleSignIn: Sendable {
    public enum Failure: Error { case unexpectedAnswer }

    static let endpoint = URL(string: "https://accounts.google.com/o/oauth2/v2/auth")!
    static let tokenEndpoint = URL(string: "https://oauth2.googleapis.com/token")!

    let clientID: String
    let verifier: String
    let challenge: String
    let state: String
    public let nonce: String

    public init(clientID: String, verifier: String, challenge: String, state: String, nonce: String) {
        self.clientID = clientID
        self.verifier = verifier
        self.challenge = challenge
        self.state = state
        self.nonce = nonce
    }

    public var callbackScheme: String {
        clientID.split(separator: ".").reversed().joined(separator: ".")
    }

    var redirect: String { "\(callbackScheme):/oauth2redirect" }

    public var url: URL {
        var parts = URLComponents(url: Self.endpoint, resolvingAgainstBaseURL: false)!
        parts.queryItems = [
            URLQueryItem(name: "client_id", value: clientID),
            URLQueryItem(name: "redirect_uri", value: redirect),
            URLQueryItem(name: "response_type", value: "code"),
            URLQueryItem(name: "scope", value: "openid email profile"),
            URLQueryItem(name: "code_challenge", value: challenge),
            URLQueryItem(name: "code_challenge_method", value: "S256"),
            URLQueryItem(name: "state", value: state),
            URLQueryItem(name: "nonce", value: nonce),
            URLQueryItem(name: "prompt", value: "select_account"),
        ]
        return parts.url!
    }

    func code(from callback: URL) throws -> String {
        let items = URLComponents(url: callback, resolvingAgainstBaseURL: false)?.queryItems ?? []
        let value = { (name: String) in items.first { $0.name == name }?.value }
        guard value("state") == state, let code = value("code") else { throw Failure.unexpectedAnswer }
        return code
    }

    func tokenForm(code: String) -> Data {
        var parts = URLComponents()
        parts.queryItems = [
            URLQueryItem(name: "client_id", value: clientID),
            URLQueryItem(name: "code", value: code),
            URLQueryItem(name: "code_verifier", value: verifier),
            URLQueryItem(name: "grant_type", value: "authorization_code"),
            URLQueryItem(name: "redirect_uri", value: redirect),
        ]
        let form = (parts.percentEncodedQuery ?? "").replacingOccurrences(of: "+", with: "%2B")
        return Data(form.utf8)
    }
}
