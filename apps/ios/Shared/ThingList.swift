import FioKit
import SwiftUI

struct ThingList: View {
    let title: String
    let things: [Thing]
    let roomID: String?
    let index: SiteIndex
    let isEditing: Bool

    @State private var edited: Thing?

    var body: some View {
        if things.isEmpty {
            Text("Nothing else recorded.").foregroundStyle(.secondary)
        } else {
            let groups = index.thingsByRoom(things)
            VStack(alignment: .leading, spacing: isEditing ? 28 : 16) {
                Text(title).font(.fio(.headline, .semibold))
                ForEach(groups) { group in
                    VStack(alignment: .leading, spacing: isEditing ? 14 : 6) {
                        if groups.count > 1 || group.id != roomID {
                            Text(group.room ?? "No room").font(.fio(.subheadline)).foregroundStyle(.secondary)
                        }
                        ForEach(group.things) { row($0) }
                    }
                }
            }
            .sheet(item: $edited) { ThingSheet(thing: $0, site: index.site) }
        }
    }

    @ViewBuilder
    private func row(_ named: RoomThings.Named) -> some View {
        if isEditing {
            HStack {
                Text(named.name)
                Spacer()
                Button("Edit") { edited = things.first { $0.id == named.id } }
                    .font(.fio(.body, .medium))
                    .accessibilityLabel("Edit \(named.name)")
            }
        } else {
            Text(named.name)
        }
    }
}
