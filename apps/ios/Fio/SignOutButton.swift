import SwiftUI

struct SignOutButton: View {
    @Environment(AppModel.self) private var model
    @Environment(Account.self) private var account
    @Environment(\.dismiss) private var dismiss
    @State private var confirmsLoss = false

    var body: some View {
        Button("Sign out") {
            Task {
                if await account.unsyncedSites() > 0 {
                    confirmsLoss = true
                } else {
                    await signOut()
                }
            }
        }
        .confirmationDialog("Sign out and lose changes?", isPresented: $confirmsLoss, titleVisibility: .visible) {
            Button("Sign out anyway", role: .destructive) {
                Task { await signOut() }
            }
        } message: {
            Text("Some changes haven’t reached your account yet. Signing out deletes them.")
        }
    }

    private func signOut() async {
        await account.signOut(model: model)
        dismiss()
    }
}
