import FioKit
import SwiftUI

struct RouteDestination: View {
    let route: Route

    var body: some View {
        switch route {
        case .module(let id): ModuleDetailView(moduleID: id)
        case .port(let cabinetID, let n): PortDetailView(cabinetID: cabinetID, n: n)
        case .room(let id): RoomDetailView(roomID: id)
        case .need(let need): NeedView(need: need)
        case .things(let need, let roomID): ThingsView(need: need, roomID: roomID)
        case .wholeRoom(let need, let roomID): WholeRoomView(need: need, roomID: roomID)
        case .answer(let need, let moduleID, let pointIDs): AnswerView(need: need, moduleID: moduleID, pointIDs: pointIDs)
        }
    }
}

struct ShareSiteLinkButton: View {
    @Environment(AppModel.self) private var model
    var route: Route?

    var body: some View {
        if let link = model.link(for: route) {
            ShareLink(item: link.universalURL) {
                Label("Share link", systemImage: "square.and.arrow.up")
            }
        }
    }
}

struct ModuleDetailView: View {
    let moduleID: String

    var body: some View {
        AnswerView(need: .code, moduleID: moduleID)
    }
}

struct PortDetailView: View {
    let cabinetID: String
    let n: Int

    var body: some View {
        SiteContent { index in
            let port = index.port(cabinetID: cabinetID, n: n)
            List {
                Section {
                    DetailHeader(
                        badge: CodeBadge(port: n, size: .large),
                        title: index.title(ofPort: n, cabinetID: cabinetID),
                        subtitle: "\(index.portLabel(n, cabinetID: cabinetID)) → switch port \(n)"
                    )
                    Callout(text: callout(port), tone: .network)
                    if let cabinet = index.cabinet(id: cabinetID) {
                        PatchPanelGrid(cabinet: cabinet, highlighted: n, compact: true, interactive: false)
                            .accessibilityHidden(true)
                    }
                }
                .listRowSeparator(.hidden)

                if let port {
                    Section("Details") {
                        LabeledContent("Leads to", value: index.title(ofPort: n, cabinetID: cabinetID))
                        LabeledContent("Device", value: port.deviceText)
                        LabeledContent("Switch", value: port.poe ? "Port \(n) · PoE" : "Port \(n)")
                    }
                    if let ref = index.room(id: port.roomId) {
                        Section {
                            NavigationLink(value: Route.room(ref.room.id)) {
                                Label("Everything in \(ref.room.name)", systemImage: "square.split.2x2")
                            }
                        }
                    }
                }
            }
            .listStyle(.insetGrouped)
            .navigationTitle("P\(n)")
            .navigationBarTitleDisplayMode(.inline)
        }
        .toolbar { ShareSiteLinkButton(route: .port(cabinetID: cabinetID, n: n)) }
    }

    private func callout(_ port: Port?) -> String {
        guard let port else { return "Spare. Nothing is recorded for this port." }
        if port.poe { return "Powered over the cable (PoE). Unplugging port \(port.n) switches the \(port.deviceText.lowercased()) off." }
        if !port.device.isEmpty { return "Data only. No breaker involved." }
        return "Wired, but nothing is plugged in at the wall."
    }
}

struct RoomDetailView: View {
    let roomID: String

    var body: some View {
        SiteContent { index in
            if let contents = index.contents(ofRoom: roomID) {
                List {
                    if contents.isEmpty {
                        ContentUnavailableView("Nothing recorded in \(contents.room.name)", systemImage: "square.dashed")
                            .listRowBackground(Color.clear)
                    }
                    ForEach(contents.circuits) { circuit in
                        Section {
                            NavigationLink(value: Route.module(circuit.module.id)) {
                                HStack(spacing: 12) {
                                    CodeBadge(module: circuit.module, size: .small)
                                    Text(index.title(of: circuit.module)).font(.fio(.subheadline)).foregroundStyle(.secondary)
                                }
                            }
                            ForEach(circuit.points) { point in
                                PointLabel(room: nil, name: point.name, symbol: point.kind.symbol)
                            }
                        }
                    }
                    if !contents.ports.isEmpty {
                        Section("Network") {
                            ForEach(contents.ports) { item in
                                NavigationLink(value: Route.port(cabinetID: item.cabinetID, n: item.port.n)) {
                                    PortRow(item: item, index: index)
                                }
                            }
                        }
                    }
                }
                .listStyle(.insetGrouped)
                .navigationTitle(contents.room.name)
                .toolbarTitleDisplayMode(.inline)
            } else {
                ContentUnavailableView("This room no longer exists", systemImage: "square.dashed")
            }
        }
    }
}
