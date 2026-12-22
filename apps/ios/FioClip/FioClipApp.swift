import FioKit
import StoreKit
import SwiftUI

@main
struct FioClipApp: App {
    @State private var model = AppModel(repository: AppDependencies.repository, usesSingleStack: true)

    init() {
        FioAppearance.apply()
    }

    var body: some Scene {
        WindowGroup {
            ClipRootView()
                .environment(model)
                .font(.fio(.body))
                .onContinueUserActivity(NSUserActivityTypeBrowsingWeb) { activity in
                    guard let url = activity.webpageURL else { return }
                    Task { await model.open(url) }
                }
        }
    }
}

struct ClipRootView: View {
    @Environment(AppModel.self) private var model
    @State private var showsAppOverlay = true

    var body: some View {
        @Bindable var model = model
        NavigationStack(path: $model.findPath) {
            FindView()
                .navigationDestination(for: Route.self) { RouteDestination(route: $0) }
        }
        .tint(.fioAccent)
        .appStoreOverlay(isPresented: $showsAppOverlay) {
            SKOverlay.AppClipConfiguration(position: .bottom)
        }
        .alert(
            "Can't open that home",
            isPresented: Binding(get: { model.notice != nil }, set: { if !$0 { model.notice = nil } })
        ) {
            Button("OK", role: .cancel) {}
        } message: {
            Text(model.notice ?? "")
        }
        .task { await model.start() }
    }
}
