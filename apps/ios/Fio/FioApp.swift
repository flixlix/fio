import SwiftUI

@main
struct FioApp: App {
    @State private var model = AppModel(repository: AppDependencies.repository)

    var body: some Scene {
        WindowGroup {
            RootView()
                .environment(model)
        }
    }
}
