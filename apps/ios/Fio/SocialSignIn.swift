import AuthenticationServices
import CryptoKit
import FioKit
import SwiftUI

struct SocialSignInSection: View {
    @Environment(AppModel.self) private var model
    @Environment(Account.self) private var account
    @Environment(\.webAuthenticationSession) private var browser
    @Environment(\.colorScheme) private var scheme
    @State private var nonce = ""

    private let height: CGFloat = 50

    var body: some View {
        let methods = account.methods
        if methods.googleIosClientId != nil || methods.appleOnIos {
            Section {
                VStack(spacing: 12) {
                    if let clientID = methods.googleIosClientId {
                        Button {
                            Task { await google(clientID) }
                        } label: {
                            Label {
                                Text("Continue with Google").font(.fio(.body, .medium))
                            } icon: {
                                Image("GoogleMark")
                            }
                            .frame(maxWidth: .infinity, minHeight: height)
                            .background(.background.secondary, in: .rect(cornerRadius: 12))
                            .overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(.quaternary) }
                        }
                        .buttonStyle(.plain)
                    }
                    if methods.appleOnIos {
                        SignInWithAppleButton(.continue, onRequest: prepare, onCompletion: finish)
                            .signInWithAppleButtonStyle(scheme == .dark ? .white : .black)
                            .frame(height: height)
                            .clipShape(.rect(cornerRadius: 12))
                            .id(scheme)
                    }
                }
                .listRowInsets(EdgeInsets())
                .listRowBackground(Color.clear)
            }
        }
    }

    private func google(_ clientID: String) async {
        let verifier = Secret.random()
        let request = GoogleSignIn(
            clientID: clientID, verifier: verifier, challenge: Secret.challenge(for: verifier),
            state: Secret.random(), nonce: Secret.random())
        do {
            let callback = try await browser.authenticate(
                using: request.url, callbackURLScheme: request.callbackScheme)
            await account.signIn(model: model) { try await $0.signIn(google: request, callback: callback) }
        } catch ASWebAuthenticationSessionError.canceledLogin {
            return
        } catch {
            account.problem = Account.socialProblem
        }
    }

    private func prepare(_ request: ASAuthorizationAppleIDRequest) {
        nonce = Secret.random()
        request.requestedScopes = [.email, .fullName]
        request.nonce = Secret.hex(nonce)
    }

    private func finish(_ result: Result<ASAuthorization, any Error>) {
        switch result {
        case .failure(let error as ASAuthorizationError) where error.code == .canceled: return
        case .failure: account.problem = Account.socialProblem
        case .success(let authorization):
            guard let apple = authorization.credential as? ASAuthorizationAppleIDCredential,
                let token = apple.identityToken.flatMap({ String(data: $0, encoding: .utf8) })
            else {
                account.problem = Account.socialProblem
                return
            }
            let credential = AppleCredential(
                idToken: token, nonce: nonce, firstName: apple.fullName?.givenName,
                lastName: apple.fullName?.familyName)
            Task { await account.signIn(model: model) { try await $0.signIn(apple: credential) } }
        }
    }
}

private enum Secret {
    static func random() -> String {
        base64URL(SymmetricKey(size: .bits256).withUnsafeBytes { Data($0) })
    }

    static func challenge(for verifier: String) -> String {
        base64URL(Data(SHA256.hash(data: Data(verifier.utf8))))
    }

    static func hex(_ text: String) -> String {
        SHA256.hash(data: Data(text.utf8)).map { String(format: "%02x", $0) }.joined()
    }

    private static func base64URL(_ data: Data) -> String {
        data.base64EncodedString()
            .replacingOccurrences(of: "+", with: "-")
            .replacingOccurrences(of: "/", with: "_")
            .replacingOccurrences(of: "=", with: "")
    }
}
