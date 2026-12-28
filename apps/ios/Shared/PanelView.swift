import FioKit
import SwiftUI

struct PanelView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.dynamicTypeSize) private var typeSize
    @State private var panelID = ""
    @State private var selectedID: String?
    @State private var failed = false

    var body: some View {
        SiteContent { index in
            let site = index.site
            if let panel = site.panel(id: panelID) ?? site.panels.first {
                let selected = panel.switches.first { $0.id == selectedID }
                ScrollViewReader { proxy in
                    ScrollView {
                        VStack(alignment: .leading, spacing: 18) {
                            if site.panels.count > 1 { PanelPicker(site: site, selection: $panelID) }
                            PanelDrawing(
                                panel: panel, index: index, selected: selected,
                                onTap: { selectedID = $0.id == selectedID ? nil : $0.id },
                                onAdd: model.usesSingleStack ? nil : { add(row: $0, to: panel) }
                            )
                            .id(panel.id)
                            .padding(.horizontal, -16)
                            if selected == nil {
                                Text(
                                    panel.switches.isEmpty
                                        ? "No switches yet." : "Tap a switch to see what it turns off."
                                )
                                .foregroundStyle(.secondary)
                                .padding(.horizontal, 16)
                            } else if typeSize.isAccessibilitySize {
                                card(selected, index)
                            }
                        }
                        .padding(.horizontal, 16)
                        .padding(.vertical, 8)
                    }
                    .safeAreaInset(edge: .bottom) {
                        if !typeSize.isAccessibilitySize {
                            card(selected, index)
                                .shadow(color: .black.opacity(0.12), radius: 12, y: 2)
                                .padding(.horizontal, 16)
                                .padding(.bottom, 12)
                        }
                    }
                    .onChange(of: selectedID) {
                        guard let selectedID else { return }
                        withAnimation(.snappy) { proxy.scrollTo(selectedID) }
                    }
                }
                .animation(.fioSettle, value: selectedID)
            } else {
                NoPanel(siteID: site.id)
            }
        }
        .background(Color(.systemGroupedBackground))
        .navigationTitle("Panel")
        .onChange(of: model.siteID) { selectedID = nil }
        .onChange(of: panelID) { selectedID = nil }
        .alert("That didn’t save. Try again.", isPresented: $failed) {
            Button("OK", role: .cancel) {}
        }
    }

    private func add(row: Int, to panel: Panel) {
        Task { failed = await !model.addSwitch(row: row, inPanel: panel.id) }
    }

    @ViewBuilder
    private func card(_ sw: Switch?, _ index: SiteIndex) -> some View {
        if let sw {
            SwitchCard(sw: sw, index: index) { model.push(.sw(sw.id)) }
                .transition(.opacity)
        }
    }
}

private struct PanelPicker: View {
    let site: Site
    @Binding var selection: String

    @Environment(\.dynamicTypeSize) private var typeSize

    var body: some View {
        let shown = site.panel(id: selection) ?? site.panels.first
        let picker = Picker("Panel", selection: Binding(get: { shown?.id ?? "" }, set: { selection = $0 })) {
            ForEach(site.panels) { Text($0.name).tag($0.id) }
        }
        if site.panels.count > 3 || typeSize.isAccessibilitySize {
            picker.pickerStyle(.menu)
        } else {
            picker.pickerStyle(.segmented)
        }
    }
}

private struct NoPanel: View {
    @Environment(AppModel.self) private var model
    let siteID: SiteID

    var body: some View {
        ContentUnavailableView {
            Label("No panel yet", systemImage: "square.grid.3x2")
        } description: {
            Text("Adding one takes about 2 minutes.")
        } actions: {
            if !model.usesSingleStack {
                Button("Set up a panel") { model.flow = .setup(siteID) }
                    .buttonStyle(.borderedProminent)
            }
        }
    }
}
