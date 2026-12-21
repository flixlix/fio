import FioKit
import SwiftUI

struct AccountView: View {
    @Environment(AppModel.self) private var model
    @Environment(Account.self) private var account
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            Form {
                if let session = account.session, account.step == .email, !account.status.signedOut {
                    SignedInSections(session: session)
                } else {
                    SignInSections()
                }
            }
            .navigationTitle(account.isSignedIn ? "Account" : "Sign in")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("Done") { dismiss() }
                }
            }
            .disabled(account.isWorking)
        }
        .onAppear { account.problem = account.status.signedOut ? account.problem : nil }
    }
}

private struct SignedInSections: View {
    @Environment(AppModel.self) private var model
    @Environment(Account.self) private var account
    @Environment(\.dismiss) private var dismiss
    @State private var confirmsDelete = false

    let session: AuthSession

    var body: some View {
        Section {
            LabeledContent("Signed in as", value: session.email)
        } footer: {
            if let notice = account.notice { Text(notice) }
        }
        Section {
            HStack {
                Label(syncText, systemImage: syncIcon)
                Spacer()
                if account.isWorking { ProgressView() }
            }
            Button("Sync now") {
                Task { await account.refresh(model: model) }
            }
        } footer: {
            ProblemText(text: account.status.problem ?? account.problem)
        }
        Section {
            Button("Sign out") {
                Task {
                    await account.signOut(model: model)
                    dismiss()
                }
            }
        } footer: {
            Text("Your sites stay in your account and leave this phone.")
        }
        Section {
            Button("Delete account", role: .destructive) { confirmsDelete = true }
        } footer: {
            Text("Deletes your account and the sites only you use. Sites you share go to someone you share them with.")
        }
        .confirmationDialog("Delete your fio account?", isPresented: $confirmsDelete, titleVisibility: .visible) {
            Button("Delete account", role: .destructive) {
                Task {
                    if await account.deleteAccount(model: model) { dismiss() }
                }
            }
        } message: {
            Text("This can’t be undone.")
        }
    }

    private var syncText: String {
        let status = account.status
        if status.offline, status.waiting > 0 {
            return status.waiting == 1 ? "1 site waits to sync" : "\(status.waiting) sites wait to sync"
        }
        if status.offline { return "Offline. Edits sync when you’re back." }
        if status.waiting > 0 { return "Syncing…" }
        return "Up to date"
    }

    private var syncIcon: String {
        let status = account.status
        if status.offline { return "icloud.slash" }
        if status.waiting > 0 { return "arrow.triangle.2.circlepath" }
        return "checkmark.icloud"
    }
}
