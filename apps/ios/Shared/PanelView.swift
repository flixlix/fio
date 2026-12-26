import FioKit
import SwiftUI

struct PanelView: View {
    @Environment(AppModel.self) private var model
    @State private var panelID = ""

    var body: some View {
        SiteContent { index in
            let site = index.site
            List {
                if site.panels.count > 1 {
                    PanelPicker(site: site, selection: $panelID)
                }
                if let panel = site.panel(id: panelID) ?? site.panels.first {
                    if !model.usesSingleStack { MapSection(site: site) }
                    RowSections(panel: panel, index: index)
                        .id(panel.id)
                } else {
                    NoPanel(siteID: site.id)
                }
            }
            .listStyle(.insetGrouped)
            .onChange(of: site.id, initial: true) {
                if site.panel(id: panelID) == nil { panelID = site.panels.first?.id ?? "" }
            }
        }
        .navigationTitle("Panel")
    }
}

private struct PanelPicker: View {
    let site: Site
    @Binding var selection: String

    @Environment(\.dynamicTypeSize) private var typeSize

    var body: some View {
        let picker = Picker("Panel", selection: $selection) {
            ForEach(site.panels) { Text($0.name).tag($0.id) }
        }
        Section {
            if site.panels.count > 3 || typeSize.isAccessibilitySize {
                picker
            } else {
                picker
                    .pickerStyle(.segmented)
                    .listRowBackground(Color.clear)
                    .listRowInsets(EdgeInsets())
            }
        }
    }
}

private struct RowSections: View {
    @Environment(AppModel.self) private var model
    let panel: Panel
    let index: SiteIndex
    @State private var row = 1

    var body: some View {
        let switches = panel.switches.filter { $0.row == row }
        Section {
            VStack(spacing: 12) {
                if panel.rowCount > 1 { RowStepper(row: $row, count: panel.rowCount) }
                RowStrip(panel: panel, row: row, onTap: { model.push(.sw($0.id)) })
            }
            .listRowInsets(EdgeInsets())
            .listRowBackground(Color.clear)
        }
        Section {
            if switches.isEmpty {
                Text("Nothing in this row yet.").foregroundStyle(.secondary)
            }
            ForEach(switches) { sw in
                NavigationLink(value: Route.sw(sw.id)) {
                    SwitchRow(sw: sw, title: index.summary(of: sw))
                }
            }
        }
    }
}

private struct MapSection: View {
    @Environment(AppModel.self) private var model
    let site: Site

    var body: some View {
        let progress = Mapping(site: site, state: model.mappingState(for: site.id))
        if let next = progress.nextSwitch(after: progress.state.last), let code = site.sw(next)?.code {
            Section {
                Button {
                    model.flow = .mapNext(site.id)
                } label: {
                    HStack {
                        Text("Map \(code) next")
                        Spacer()
                        Text("\(progress.mappedCount()) of \(progress.totalCount()) done")
                            .foregroundStyle(.secondary)
                    }
                }
            }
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
        .listRowBackground(Color.clear)
    }
}
