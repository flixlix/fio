import FioKit
import SwiftUI

struct RootView: View {
    @Environment(AppModel.self) private var model
    @Environment(Account.self) private var account
    @Environment(\.scenePhase) private var scenePhase
    @State private var isScanning = false

    var body: some View {
        @Bindable var model = model
        TabView(selection: $model.tab) {
            Tab("Find", systemImage: "magnifyingglass", value: AppTab.find) {
                NavigationStack(path: $model.findPath) {
                    FindView().browseChrome(isScanning: $isScanning)
                }
            }
            Tab("Panel", systemImage: "square.grid.3x2", value: AppTab.panel) {
                NavigationStack(path: $model.panelPath) {
                    PanelView().browseChrome(isScanning: $isScanning)
                }
            }
            Tab("Rooms", systemImage: "house", value: AppTab.rooms) {
                NavigationStack(path: $model.roomsPath) {
                    RoomsView().browseChrome(isScanning: $isScanning)
                }
            }
            Tab("Network", systemImage: "network", value: AppTab.network) {
                NavigationStack(path: $model.networkPath) {
                    NetworkView().browseChrome(isScanning: $isScanning)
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
                .font(.fio(.body))
        }
        .sheet(isPresented: $model.showsSites, onDismiss: startOverIfEmpty) {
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
                .font(.fio(.body))
        }
        .alert(
            "Can't open that site",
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

    private func startOverIfEmpty() {
        if model.sites.isEmpty, model.flow == nil { model.flow = .setup(nil) }
    }
}

private struct BrowseChrome: ViewModifier {
    @Binding var isScanning: Bool

    func body(content: Content) -> some View {
        content
            .navigationDestination(for: Route.self) { RouteDestination(route: $0) }
            .toolbar {
                ToolbarItem(placement: .topBarLeading) { SiteMenu() }
                ToolbarItem(placement: .topBarTrailing) {
                    Button {
                        isScanning = true
                    } label: {
                        Label("Scan", systemImage: "qrcode.viewfinder")
                    }
                }
            }
    }
}

extension View {
    func browseChrome(isScanning: Binding<Bool>) -> some View {
        modifier(BrowseChrome(isScanning: isScanning))
    }
}

struct SiteMenu: View {
    @Environment(AppModel.self) private var model
    @Environment(Account.self) private var account

    var body: some View {
        Menu {
            Picker(
                "Site",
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
            Button {
                model.flow = .setup(nil)
            } label: {
                Label("New site", systemImage: "plus")
            }
            Button {
                model.showsSites = true
            } label: {
                Label("Manage sites", systemImage: "list.bullet")
            }
            if model.index?.site.panels.isEmpty == false {
                Button {
                    model.showsLabels = true
                } label: {
                    Label("Print labels", systemImage: "printer")
                }
            }
            if let link = model.link() {
                ShareLink(item: link.universalURL) {
                    Label("Share site link", systemImage: "square.and.arrow.up")
                }
            }
            Divider()
            Button {
                account.isShowing = true
            } label: {
                if account.isSignedIn {
                    Label("Account and sync", systemImage: "person.crop.circle")
                } else {
                    Label("Sign in to sync", systemImage: "arrow.triangle.2.circlepath")
                }
            }
        } label: {
            Label(model.index?.site.name ?? "Site", systemImage: "house.lodge")
                .labelStyle(.titleAndIcon)
        }
    }
}
