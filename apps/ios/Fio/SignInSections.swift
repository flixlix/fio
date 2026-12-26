import SwiftUI

struct SignInSections: View {
    @Environment(AppModel.self) private var model
    @Environment(Account.self) private var account
    @State private var email = ""
    @State private var code = ""
    @FocusState private var focused: Bool

    private let codeLength = 6

    var body: some View {
        switch account.step {
        case .email: emailSection
        case .code(let address): codeSection(address)
        }
    }

    @ViewBuilder private var emailSection: some View {
        Section {
            TextField("Email", text: $email)
                .textContentType(.emailAddress)
                .keyboardType(.emailAddress)
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled()
                .submitLabel(.send)
                .focused($focused)
                .onSubmit(send)
        } header: {
            Text("Keep your homes in your fio account. They sync with fio on the web and your other devices.")
                .textCase(nil)
                .font(.fio(.subheadline))
                .foregroundStyle(.secondary)
                .padding(.bottom, 8)
        }
        Section {
            PrimaryButton(account.isWorking ? "Sending…" : "Email me a code", action: send)
                .disabled(email.trimmingCharacters(in: .whitespaces).isEmpty || account.isWorking)
                .listRowInsets(EdgeInsets())
                .listRowBackground(Color.clear)
        } footer: {
            VStack(alignment: .leading, spacing: 8) {
                ProblemText(text: account.problem)
                if !account.isSignedIn {
                    Text("No password. Homes on this phone move into your account when you sign in.")
                }
            }
        }
        .onAppear {
            email = account.session?.email ?? email
            focused = true
        }
        SocialSignInSection()
            .task { await account.loadMethods() }
        if account.isSignedIn {
            Section { SignOutButton() }
        }
    }

    @ViewBuilder private func codeSection(_ address: String) -> some View {
        Section {
            TextField("6-digit code", text: $code)
                .textContentType(.oneTimeCode)
                .keyboardType(.numberPad)
                .font(.fio(.title2, mono: true))
                .focused($focused)
                .onChange(of: code) {
                    if code.filter(\.isNumber).count == codeLength { verify() }
                }
        } header: {
            Text("We emailed a code to \(address). It works for 10 minutes.")
                .textCase(nil)
                .font(.fio(.subheadline))
                .foregroundStyle(.secondary)
                .padding(.bottom, 8)
        }
        Section {
            PrimaryButton(account.isWorking ? "Signing in…" : "Sign in", action: verify)
                .disabled(code.filter(\.isNumber).count != codeLength || account.isWorking)
                .listRowInsets(EdgeInsets())
                .listRowBackground(Color.clear)
        } footer: {
            VStack(alignment: .leading, spacing: 8) {
                ProblemText(text: account.problem)
                Button("Use another email") {
                    code = ""
                    account.problem = nil
                    account.step = .email
                }
                .font(.fio(.footnote, .medium))
                Button("Send a new code") {
                    code = ""
                    Task { await account.sendCode(to: address) }
                }
                .font(.fio(.footnote, .medium))
            }
        }
        .onAppear { focused = true }
    }

    private func send() {
        let address = email
        Task { await account.sendCode(to: address) }
    }

    private func verify() {
        guard !account.isWorking else { return }
        let typed = code
        Task {
            await account.verify(typed, model: model)
            if account.problem != nil { code = "" }
        }
    }
}

struct ProblemText: View {
    let text: String?

    var body: some View {
        if let text {
            Label(text, systemImage: "exclamationmark.circle")
                .foregroundStyle(.primary)
        }
    }
}
