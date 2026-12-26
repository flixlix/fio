import FioKit
import SwiftUI

struct RoomView: View {
    let roomID: String

    var body: some View {
        SiteContent { index in
            if let contents = index.contents(ofRoom: roomID) {
                List {
                    if contents.breakers.isEmpty {
                        ContentUnavailableView(
                            "Nothing recorded in \(contents.room.name)", systemImage: "square.dashed"
                        )
                        .listRowBackground(Color.clear)
                    } else {
                        Section {
                            Text(
                                "To turn off the whole room, switch off \(Lookup.codes(contents.breakers.map(\.sw)))."
                            )
                            .listRowBackground(Color.clear)
                            .listRowInsets(EdgeInsets())
                        }
                        ForEach(contents.breakers) { breaker in
                            Section {
                                ForEach(breaker.things) {
                                    ThingLink(sw: breaker.sw, thing: $0, showsCode: false)
                                }
                            } header: {
                                HStack(spacing: 8) {
                                    CodeBadge(code: breaker.sw.code)
                                    Text(index.location(of: breaker.sw))
                                }
                                .textCase(nil)
                            }
                        }
                        Section { SafetyNote().listRowBackground(Color.clear).listRowInsets(EdgeInsets()) }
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
    var detail: String?
    @Environment(\.dynamicTypeSize) private var typeSize

    var body: some View {
        HStack(spacing: 12) {
            CodeBadge(code: sw.code)
            VStack(alignment: .leading, spacing: 2) {
                Text(title).lineLimit(typeSize.isAccessibilitySize ? nil : 2)
                if let detail {
                    Text(detail).font(.fio(.footnote)).foregroundStyle(.secondary)
                }
            }
        }
    }
}
