import FioKit
import SwiftUI

struct RootView: View {
    @Environment(AppModel.self) private var model
    @Environment(Account.self) private var account
    @Environment(\.scenePhase) private var scenePhase
    @State private var isScanning = false

    var body: some View {
        @Bindable var model = model
        TabView(selection: Binding(get: { model.tab }, set: { model.tap($0) })) {
            Tab("Rooms", systemImage: "house", value: AppTab.find) {
                NavigationStack(path: $model.findPath) {
                    FindView().browseChrome { SiteMenu(isScanning: $isScanning) }
                        .background(LeadingTabBar())
                }
            }
            Tab("Panel", systemImage: "square.grid.3x2", value: AppTab.panel) {
                NavigationStack(path: $model.panelPath) {
                    PanelView().browseChrome { PanelMenu() }
                }
            }
        }
        .tint(.fioAccent)
        .sheet(isPresented: $isScanning) {
            ScannerSheet()
        }
        .sheet(isPresented: $model.showsLabels) {
            LabelsView()
                .environment(model)
                .environment(account)
                .font(.fio(.body))
        }
        .sheet(isPresented: $model.editsLabels) {
            if let site = model.index?.site {
                EditLabelsView(site: site)
                    .environment(model)
                    .environment(account)
                    .font(.fio(.body))
            }
        }
        .sheet(item: $model.editedPanel) { panel in
            if let site = model.index?.site {
                PanelDetailsView(site: site, panel: panel)
                    .environment(model)
                    .font(.fio(.body))
            }
        }
        .sheet(isPresented: $model.showsSites, onDismiss: startOver) {
            SitesView()
                .environment(model)
                .font(.fio(.body))
        }
        .sheet(isPresented: Bindable(account).isShowing) {
            AccountView()
                .environment(model)
                .environment(account)
                .font(.fio(.body))
                .presentationDetents([.medium, .large])
                .presentationBackground(Color(.systemGroupedBackground))
        }
        .fullScreenCover(item: $model.flow) { flow in
            FlowView(flow: flow)
                .environment(model)
                .environment(\.photoSteps, PhotoSteps { AnyView(PhotoStepView(step: $0).environment(account)) })
                .font(.fio(.body))
        }
        .alert(
            "Can't open that home",
            isPresented: Binding(get: { model.notice != nil }, set: { if !$0 { model.notice = nil } })
        ) {
            Button("OK", role: .cancel) {}
        } message: {
            Text(model.notice ?? "")
        }
        .task {
            await model.start()
            FioShortcuts.updateAppShortcutParameters()
        }
        .onChange(of: model.siteID) {
            FioShortcuts.updateAppShortcutParameters()
        }
        .onChange(of: scenePhase) {
            guard scenePhase == .active else { return }
            Task { await account.refresh(model: model) }
        }
        .onOpenURL { url in
            Task { await model.open(url) }
        }
    }

    private func startOver() {
        if model.wantsNewSite || model.sites.isEmpty, model.flow == nil { model.flow = .setup(nil) }
        model.wantsNewSite = false
    }
}

extension View {
    fileprivate func browseChrome(@ViewBuilder menu: @escaping () -> some View) -> some View {
        navigationDestination(for: Route.self) { RouteDestination(route: $0) }
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Menu(content: menu) { Label("More", systemImage: "ellipsis") }
                }
            }
    }
}

private struct SiteMenu: View {
    @Environment(AppModel.self) private var model
    @Environment(Account.self) private var account
    @Binding var isScanning: Bool

    var body: some View {
        if model.sites.count > 1 {
            Picker(
                "Home",
                selection: Binding(
                    get: { model.siteID },
                    set: { id in
                        guard let id else { return }
                        Task { await model.select(site: id) }
                    }
                )
            ) {
                ForEach(model.sites) { site in
                    Text(site.name).tag(Optional(site.id))
                }
            }
        }
        if model.index?.site.panels.isEmpty == false {
            Button("The power is out", systemImage: "bolt.slash") { model.push(.powerOut) }
        }
        Button("Scan a code", systemImage: "qrcode.viewfinder") { isScanning = true }
        if let link = model.link() {
            ShareLink(item: link.universalURL) {
                Label("Share link", systemImage: "square.and.arrow.up")
            }
        }
        Button("Homes", systemImage: "house") { model.showsSites = true }
        Button(
            account.isSignedIn ? "Account" : "Sign in to sync",
            systemImage: account.isSignedIn ? "person.crop.circle" : "arrow.triangle.2.circlepath"
        ) { account.isShowing = true }
    }
}

private struct PanelMenu: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        if let site = model.index?.site {
            if !site.panels.isEmpty {
                Button("Edit labels", systemImage: "character.cursor.ibeam") { model.editsLabels = true }
                Button("Print labels", systemImage: "printer") { model.showsLabels = true }
                Button("Map the switches", systemImage: "checklist") { model.flow = .mapping(site.id) }
                if site.panels.count == 1 {
                    Button("Panel settings", systemImage: "slider.horizontal.3") { model.editedPanel = site.panels[0] }
                } else {
                    Menu("Panel settings", systemImage: "slider.horizontal.3") {
                        ForEach(site.panels) { panel in
                            Button(panel.name) { model.editedPanel = panel }
                        }
                    }
                }
            }
            Button("Add a panel", systemImage: "plus") { model.flow = .setup(site.id) }
        }
    }
}
