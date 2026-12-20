import FioKit
import SwiftUI

struct PanelView: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        SiteContent { index in
            List {
                if index.layouts.isEmpty {
                    ContentUnavailableView {
                        Label("No panel yet", systemImage: "square.grid.3x2")
                    } description: {
                        Text("Describe the panel in about 2 minutes, then find out what each switch does.")
                    } actions: {
                        Button("Set up a panel") { model.flow = .setup(index.site.id) }
                            .buttonStyle(.borderedProminent)
                    }
                    .listRowBackground(Color.clear)
                } else {
                    MappingSection(site: index.site)
                }
                ForEach(index.layouts) { layout in
                    Section {
                        PanelDiagram(layout: layout)
                    } header: {
                        if index.layouts.count > 1 { Text(layout.panel.name) }
                    } footer: {
                        Text("Tap a module to see what it feeds. Red is the main switch, blue are RCDs.")
                    }
                    .listRowInsets(EdgeInsets(top: 8, leading: 8, bottom: 8, trailing: 8))

                    ForEach(layout.rows.filter { !$0.modules.isEmpty }) { row in
                        Section(index.layouts.count > 1 ? "\(layout.panel.name) · Row \(row.number)" : "Row \(row.number)") {
                            ForEach(row.modules) { placed in
                                NavigationLink(value: Route.module(placed.module.id)) {
                                    ModuleRow(module: placed.module, index: index)
                                }
                            }
                        }
                    }
                }
            }
            .listStyle(.insetGrouped)
        }
        .navigationTitle("Panel")
    }
}

private struct MappingSection: View {
    @Environment(AppModel.self) private var model
    let site: Site

    var body: some View {
        let progress = Mapping(site: site, state: model.mappingState(for: site.id))
        let total = progress.totalCount()
        let mapped = progress.mappedCount()
        Section {
            Button {
                model.flow = .mapping(site.id)
            } label: {
                LabeledContent {
                    Text("\(mapped) of \(total)").monospacedDigit()
                } label: {
                    Label(mapped < total ? "Map the switches" : "Check the mapping", systemImage: "checklist")
                }
            }
            Button {
                model.flow = .setup(site.id)
            } label: {
                Label("Add another panel", systemImage: "plus.square.on.square")
            }
        } footer: {
            Text(mapped < total ? "Switch each switch off and note what goes dark." : "Every switch is mapped.")
        }
    }
}

struct RoomsView: View {
    enum Filter: String, CaseIterable, Identifiable {
        case all = "All"
        case power = "Power"
        case network = "Network"
        var id: Self { self }
    }

    @State private var filter: Filter = .all

    var body: some View {
        SiteContent { index in
            List {
                Section {
                    Picker("Show", selection: $filter) {
                        ForEach(Filter.allCases) { Text($0.rawValue).tag($0) }
                    }
                    .pickerStyle(.segmented)
                    .listRowBackground(Color.clear)
                    .listRowInsets(EdgeInsets())
                }
                ForEach(index.site.floors) { floor in
                    let rooms = floor.rooms.compactMap { index.contents(ofRoom: $0.id) }.filter(include)
                    if !rooms.isEmpty {
                        Section(floor.name) {
                            ForEach(rooms, id: \.room.id) { contents in
                                NavigationLink(value: Route.room(contents.room.id)) {
                                    RoomRow(contents: contents)
                                }
                            }
                        }
                    }
                }
            }
            .listStyle(.insetGrouped)
        }
        .navigationTitle("Rooms")
    }

    private func include(_ contents: RoomContents) -> Bool {
        switch filter {
        case .all: !contents.isEmpty
        case .power: !contents.circuits.isEmpty
        case .network: !contents.ports.isEmpty
        }
    }
}

struct RoomRow: View {
    let contents: RoomContents

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(contents.room.name)
            Text(summary).font(.fio(.footnote)).foregroundStyle(.secondary)
        }
    }

    private var summary: String {
        let points = contents.circuits.flatMap(\.points)
        var parts: [String] = []
        for kind in PointKind.allCases {
            let count = points.filter { $0.kind == kind }.count
            if count > 0 { parts.append(plural(count, kind.rawValue)) }
        }
        if !contents.ports.isEmpty { parts.append(plural(contents.ports.count, "port")) }
        let codes = contents.circuits.map(\.module.code)
        if !codes.isEmpty { parts.append(codes.joined(separator: ", ")) }
        return parts.joined(separator: " · ")
    }
}

struct NetworkView: View {
    var body: some View {
        SiteContent { index in
            List {
                if index.site.cabinets.isEmpty {
                    ContentUnavailableView("No network cabinet yet", systemImage: "network")
                        .listRowBackground(Color.clear)
                }
                ForEach(index.site.cabinets) { cabinet in
                    Section {
                        PatchPanelGrid(cabinet: cabinet)
                    } header: {
                        if index.site.cabinets.count > 1 { Text(cabinet.name) }
                    } footer: {
                        Text("Each patch port is connected 1:1 to the same port on the switch.")
                    }
                    .listRowInsets(EdgeInsets(top: 8, leading: 8, bottom: 8, trailing: 8))

                    let items = index.allPorts.filter { $0.cabinetID == cabinet.id }
                    Section(index.site.cabinets.count > 1 ? "\(cabinet.name) · ports in use" : "Ports in use") {
                        ForEach(items) { item in
                            NavigationLink(value: Route.port(cabinetID: cabinet.id, n: item.port.n)) {
                                PortRow(item: item, index: index)
                            }
                        }
                        let spare = index.portSlots(of: cabinet) - items.count
                        if spare > 0 {
                            Text("\(plural(spare, "spare port")) with nothing recorded.").foregroundStyle(.secondary)
                        }
                    }
                }
            }
            .listStyle(.insetGrouped)
        }
        .navigationTitle("Network")
    }
}
