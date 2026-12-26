import FioKit
import SwiftUI

struct RouteDestination: View {
    let route: Route

    var body: some View {
        switch route {
        case .sw(let id): AnswerView(switchID: id)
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
