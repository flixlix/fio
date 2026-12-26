import FioKit
import SwiftUI

struct RoomView: View {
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
                    if !contents.breakers.isEmpty {
                        Section {
                            ForEach(contents.breakers) { breaker in
                                ForEach(breaker.things) { ThingLink(sw: breaker.sw, thing: $0) }
                            }
                            if contents.breakers.count > 1 {
                                NavigationLink("The whole room", value: Route.wholeRoom(roomID))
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

struct WholeRoomView: View {
    let roomID: String

    var body: some View {
        SiteContent { index in
            if let contents = index.contents(ofRoom: roomID) {
                let breakers = contents.breakers.map(\.sw)
                List {
                    Section {
                        ForEach(contents.breakers) { breaker in
                            NavigationLink(
                                value: Route.answer(switchID: breaker.id, thingIDs: breaker.things.map(\.id))
                            ) {
                                SwitchRow(
                                    sw: breaker.sw, title: Lookup.join(breaker.things.map(\.name)),
                                    detail: index.location(of: breaker.sw))
                            }
                        }
                    } header: {
                        Text("Switch off \(breakers.count == 2 ? "both" : "all \(breakers.count)")")
                    }
                    if let feeder = index.sharedFeeder(of: breakers) {
                        Section("Everything went dark?") {
                            NavigationLink(value: Route.sw(feeder.id)) {
                                SwitchRow(
                                    sw: feeder, title: "Check \(feeder.code) first",
                                    detail: index.location(of: feeder))
                            }
                        }
                    }
                    Section { SafetyNote() }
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

struct SwitchRow: View {
    let sw: Switch
    let title: String
    var detail: String?
    @Environment(\.dynamicTypeSize) private var typeSize

    var body: some View {
        HStack(spacing: 12) {
            CodeBadge(sw: sw, size: .small)
            VStack(alignment: .leading, spacing: 2) {
                Text(title).lineLimit(typeSize.isAccessibilitySize ? nil : 2)
                if let detail {
                    Text(detail).font(.fio(.footnote)).foregroundStyle(.secondary)
                }
            }
        }
    }
}
