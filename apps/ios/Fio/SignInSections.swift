import FioKit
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

    private var emailSection: some View {
        Section {
            TextField("Email", text: $email)
                .textContentType(.emailAddress)
                .keyboardType(.emailAddress)
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled()
                .submitLabel(.send)
                .focused($focused)
                .onSubmit(send)
            Button(action: send) {
                HStack(spacing: 8) {
                    if account.isWorking { ProgressView().tint(Color.fioAccentInk) }
                    Text("Email me a code").font(.fio(.body, .medium)).foregroundStyle(Color.fioAccentInk)
                }
                .frame(maxWidth: .infinity)
            }
            .buttonStyle(.borderedProminent)
            .controlSize(.large)
            .tint(.fioAccent)
            .listRowInsets(EdgeInsets())
            .listRowBackground(Color.clear)
            .disabled(email.trimmingCharacters(in: .whitespaces).isEmpty)
        } header: {
            Text("Keep your sites in your fio account. They sync with fio on the web and your other devices.")
                .textCase(nil)
                .font(.fio(.subheadline))
                .foregroundStyle(.secondary)
                .padding(.bottom, 8)
        } footer: {
            VStack(alignment: .leading, spacing: 8) {
                ProblemText(text: account.problem)
                if !account.isSignedIn {
                    Text("No password. Sites on this phone move into your account when you sign in.")
                }
            }
        }
        .onAppear { focused = true }
    }

    private func codeSection(_ address: String) -> some View {
        Section {
            TextField("6-digit code", text: $code)
                .textContentType(.oneTimeCode)
                .keyboardType(.numberPad)
                .font(.fio(.title2, mono: true))
                .focused($focused)
                .onChange(of: code) {
                    if code.filter(\.isNumber).count == codeLength { verify() }
                }
            Button(action: verify) {
                HStack(spacing: 8) {
                    if account.isWorking { ProgressView().tint(Color.fioAccentInk) }
                    Text("Sign in").font(.fio(.body, .medium)).foregroundStyle(Color.fioAccentInk)
                }
                .frame(maxWidth: .infinity)
            }
            .buttonStyle(.borderedProminent)
            .controlSize(.large)
            .tint(.fioAccent)
            .listRowInsets(EdgeInsets())
            .listRowBackground(Color.clear)
            .disabled(code.filter(\.isNumber).count != codeLength)
            Button("Use another email") {
                code = ""
                account.problem = nil
                account.step = .email
            }
        } header: {
            Text("We emailed a code to \(address). It works for 10 minutes.")
                .textCase(nil)
                .font(.fio(.subheadline))
                .foregroundStyle(.secondary)
                .padding(.bottom, 8)
        } footer: {
            VStack(alignment: .leading, spacing: 8) {
                ProblemText(text: account.problem)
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
