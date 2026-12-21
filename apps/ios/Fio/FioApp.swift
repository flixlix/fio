import SwiftUI

@main
struct FioApp: App {
    @State private var account = Account.shared
    @State private var model = AppModel(repository: Account.shared.repository)

    init() {
        FioAppearance.apply()
    }

    var body: some Scene {
        WindowGroup {
            RootView()
                .environment(model)
                .environment(account)
                .font(.fio(.body))
        }
    }
}
