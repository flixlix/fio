import SwiftUI

@main
struct FioApp: App {
    @State private var model = AppModel(repository: AppDependencies.repository)

    init() {
        FioAppearance.apply()
    }

    var body: some Scene {
        WindowGroup {
            RootView()
                .environment(model)
                .font(.fio(.body))
        }
    }
}
