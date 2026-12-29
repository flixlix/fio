import FioKit
import SwiftUI

struct RoomView: View {
    let roomID: String

    @Environment(AppModel.self) private var model

    var body: some View {
        SiteContent { index in
            if let contents = index.contents(ofRoom: roomID) {
                List {
                    if contents.breakers.isEmpty {
                        ContentUnavailableView {
                            Label("Nothing recorded in \(contents.room.name)", systemImage: "square.dashed")
                        } actions: {
                            if !model.usesSingleStack, !index.switches.isEmpty {
                                Button("Add a device") { model.flow = .addThing(index.site.id, roomID: roomID) }
                                    .buttonStyle(.borderedProminent)
                            }
                        }
                        .listRowBackground(Color.clear)
                    } else {
                        Section {
                            Text(
                                "To turn off the whole room, switch off \(Lookup.codes(contents.breakers.map(\.sw)))."
                            )
                            .listRowBackground(Color.clear)
                        }
                        ForEach(contents.breakers) { breaker in
                            Section {
                                let names = index.thingsByRoom(breaker.things).flatMap(\.things)
                                ForEach(breaker.things) { thing in
                                    ThingLink(
                                        sw: breaker.sw, thing: thing,
                                        shortName: names.first { $0.id == thing.id }?.name ?? thing.name)
                                }
                            } header: {
                                Text("\(breaker.sw.code) · \(index.location(of: breaker.sw))").textCase(nil)
                            }
                        }
                        Section { SafetyNote().listRowBackground(Color.clear) }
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

struct SwitchRow: View {
    let sw: Switch
    let title: String
    var detail = ""

    var body: some View {
        CodeRow(title: title, detail: detail, code: sw.code)
    }
}

struct CodeRow: View {
    let title: String
    var detail = ""
    let code: String

    @Environment(\.dynamicTypeSize) private var typeSize

    var body: some View {
        HStack(spacing: 12) {
            VStack(alignment: .leading, spacing: 2) {
                Text(title).lineLimit(typeSize.isAccessibilitySize ? nil : 2)
                if !detail.isEmpty {
                    Text(detail).font(.fio(.footnote)).foregroundStyle(.secondary)
                }
            }
            Spacer(minLength: 8)
            Text(code)
                .font(.fio(.subheadline, .medium, mono: true))
                .foregroundStyle(.secondary)
                .multilineTextAlignment(.trailing)
        }
    }
}
