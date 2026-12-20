import FioKit
import SwiftUI

struct PanelView: View {
    var body: some View {
        SiteContent { index in
            List {
                Section {
                    PanelDiagram(index: index)
                } footer: {
                    Text("Tap a module to see what it feeds. Red is the main switch, blue are RCDs.")
                }
                .listRowInsets(EdgeInsets(top: 8, leading: 8, bottom: 8, trailing: 8))

                ForEach(index.rows) { row in
                    Section("Row \(row.number)") {
                        ForEach(row.modules) { placed in
                            NavigationLink(value: Route.module(placed.module.id)) {
                                ModuleRow(module: placed.module, index: index)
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
                ForEach(index.floors, id: \.name) { floor in
                    let rooms = floor.rooms.filter { include(index.contents(of: $0)) }
                    if !rooms.isEmpty {
                        Section(floor.name) {
                            ForEach(rooms, id: \.self) { room in
                                NavigationLink(value: Route.room(room)) {
                                    RoomRow(contents: index.contents(of: room))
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
            Text(contents.room)
            Text(summary).font(.footnote).foregroundStyle(.secondary)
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
                Section {
                    PatchPanelGrid(index: index)
                } footer: {
                    Text("Each patch port is connected 1:1 to the same port on the switch.")
                }
                .listRowInsets(EdgeInsets(top: 8, leading: 8, bottom: 8, trailing: 8))

                Section("Ports in use") {
                    ForEach(index.ports) { port in
                        NavigationLink(value: Route.port(port.n)) { PortRow(port: port) }
                    }
                }

                let spare = index.portSlots - index.ports.count
                if spare > 0 {
                    Section {
                        Text("\(plural(spare, "spare port")) with nothing recorded.").foregroundStyle(.secondary)
                    }
                }
            }
            .listStyle(.insetGrouped)
        }
        .navigationTitle("Network")
    }
}
