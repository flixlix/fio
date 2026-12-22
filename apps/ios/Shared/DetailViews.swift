import FioKit
import SwiftUI

struct RouteDestination: View {
    let route: Route

    var body: some View {
        switch route {
        case .sw(let id): AnswerView(switchID: id)
        case .port(let cabinetID, let n): PortDetailView(cabinetID: cabinetID, n: n)
        case .room(let id): RoomView(roomID: id)
        case .wholeRoom(let id): WholeRoomView(roomID: id)
        case .answer(let switchID, let thingIDs): AnswerView(switchID: switchID, thingIDs: thingIDs)
        case .panel: PanelView()
        case .powerOut: PowerOutView()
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
                        subtitle: port?.deviceText ?? "Spare"
                    )
                    Callout(text: callout(port))
                    if let cabinet = index.cabinet(id: cabinetID) {
                        PatchPanelGrid(cabinet: cabinet, highlighted: n)
                            .accessibilityHidden(true)
                    }
                }
                .listRowSeparator(.hidden)

                if let ref = index.room(id: port?.roomId) {
                    Section {
                        NavigationLink("Everything in \(ref.room.name)", value: Route.room(ref.room.id))
                    }
                }
            }
            .listStyle(.insetGrouped)
            .navigationTitle("")
            .navigationBarTitleDisplayMode(.inline)
        }
        .toolbar { ShareSiteLinkButton(route: .port(cabinetID: cabinetID, n: n)) }
    }

    private func callout(_ port: Port?) -> String {
        guard let port else { return "Nothing is recorded for this port." }
        if port.poe {
            return
                "Powered over the cable (PoE). Unplugging port \(port.n) switches the \(port.deviceText.lowercased()) off."
        }
        if !port.device.isEmpty { return "Data only. No breaker involved." }
        return "Wired, but nothing is plugged in at the wall."
    }
}
