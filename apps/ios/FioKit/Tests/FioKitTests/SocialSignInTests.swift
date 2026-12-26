import Foundation
import Testing

@testable import FioKit

struct SocialSignInTests {
    let google = GoogleSignIn(
        clientID: "123-abc.apps.googleusercontent.com", verifier: "verifier", challenge: "challenge",
        state: "state", nonce: "nonce")

    @Test func asksGoogleWithTheReversedClientID() throws {
        #expect(google.callbackScheme == "com.googleusercontent.apps.123-abc")
        let items = URLComponents(url: google.url, resolvingAgainstBaseURL: false)?.queryItems ?? []
        let redirect = items.first { $0.name == "redirect_uri" }?.value
        #expect(redirect == "com.googleusercontent.apps.123-abc:/oauth2redirect")
        #expect(items.contains(URLQueryItem(name: "code_challenge", value: "challenge")))
        #expect(items.contains(URLQueryItem(name: "nonce", value: "nonce")))
    }

    @Test func tradesGooglesCodeForASession() async throws {
        let server = FakeServer()
        let callback = URL(string: "com.googleusercontent.apps.123-abc:/oauth2redirect?state=state&code=4%2F0A%2Bb")!
        let session = try await api(server, signedIn: false).signIn(google: google, callback: callback)
        #expect(session == AuthSession(token: FakeServer.token, email: "luca@fio.test", name: "Luca"))
        #expect(await server.googleForm.contains("code_verifier=verifier"))
        #expect(await server.googleForm.contains("code=4/0A%2Bb"))
        #expect(await server.socialToken() == ["token": "google-token", "nonce": "nonce"])
    }

    @Test func refusesAnAnswerItDidNotAskFor() async {
        let callback = URL(string: "com.googleusercontent.apps.123-abc:/oauth2redirect?state=other&code=x")!
        await #expect(throws: GoogleSignIn.Failure.self) {
            _ = try await api(FakeServer(), signedIn: false).signIn(google: google, callback: callback)
        }
    }

    @Test func anUnconfirmedAccountIsNotASignedOutOne() async {
        let server = FakeServer()
        await server.refuseLink()
        let apple = AppleCredential(idToken: "apple-token", nonce: "nonce", firstName: "Luca", lastName: nil)
        await #expect(
            throws: FioAPIError.server(status: 401, code: FioAPI.linkRefused, message: "account not linked")
        ) {
            _ = try await api(server, signedIn: false).signIn(apple: apple)
        }
    }

    @Test func readsWhichButtonsToShow() async throws {
        let methods = try await api(FakeServer(), signedIn: false).signInMethods()
        #expect(methods == SignInMethods(googleIosClientId: nil, appleOnIos: true))
    }
}
