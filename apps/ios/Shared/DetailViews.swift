import FioKit
import SwiftUI

struct RouteDestination: View {
    let route: Route

    var body: some View {
        switch route {
        case .sw(let id): SwitchDetailView(switchID: id)
        case .port(let cabinetID, let n): PortDetailView(cabinetID: cabinetID, n: n)
        case .room(let id): RoomDetailView(roomID: id)
        case .need(let need): NeedView(need: need)
        case .things(let need, let roomID): ThingsView(need: need, roomID: roomID)
        case .wholeRoom(let need, let roomID): WholeRoomView(need: need, roomID: roomID)
        case .answer(let need, let switchID, let thingIDs):
            AnswerView(need: need, switchID: switchID, thingIDs: thingIDs)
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

struct SwitchDetailView: View {
    let switchID: String

    var body: some View {
        AnswerView(need: .code, switchID: switchID)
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
                    Callout(text: callout(port))
                    if let cabinet = index.cabinet(id: cabinetID) {
                        PatchPanelGrid(cabinet: cabinet, highlighted: n)
                            .accessibilityHidden(true)
                    }
                }
                .listRowSeparator(.hidden)

                if let port {
                    Section("Details") {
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
        if port.poe {
            return
                "Powered over the cable (PoE). Unplugging port \(port.n) switches the \(port.deviceText.lowercased()) off."
        }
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
                        ContentUnavailableView(
                            "Nothing recorded in \(contents.room.name)", systemImage: "square.dashed"
                        )
                        .listRowBackground(Color.clear)
                    }
                    ForEach(contents.breakers) { breaker in
                        Section {
                            NavigationLink(value: Route.sw(breaker.sw.id)) {
                                HStack(spacing: 12) {
                                    CodeBadge(sw: breaker.sw, size: .small)
                                    Text(index.title(of: breaker.sw)).font(.fio(.subheadline)).foregroundStyle(
                                        .secondary)
                                }
                            }
                            ForEach(breaker.things) { thing in
                                ThingLabel(room: nil, name: thing.name, symbol: thing.kind.symbol)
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
