import FioKit
import SwiftUI

struct AddedThingRow: View {
    let thing: Thing
    let room: String?

    var body: some View {
        HStack(spacing: 12) {
            Image(systemName: "checkmark.circle.fill").foregroundStyle(Color.fioAccent).font(.title3)
            VStack(alignment: .leading, spacing: 2) {
                Text(thing.name)
                Text([thing.kind.title, room].compactMap { $0 }.joined(separator: " · "))
                    .font(.fio(.footnote))
                    .foregroundStyle(.secondary)
            }
            Spacer()
            Image(systemName: "chevron.right").font(.footnote).foregroundStyle(.tertiary)
        }
    }
}
