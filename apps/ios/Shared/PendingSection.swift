import FioKit
import SwiftUI

struct PendingSection: View {
    let ref: SwitchRef

    @Environment(SiteEditor.self) private var editor

    var body: some View {
        if !editor.mapping.pending.isEmpty {
            Section("Not on a switch yet") {
                ForEach(editor.mapping.pending) { thing in
                    Button {
                        editor.attach(thing, to: ref)
                    } label: {
                        HStack {
                            Image(systemName: "plus.circle.fill").foregroundStyle(Color.fioAccent)
                            Text(thing.name)
                            Spacer()
                            Text(thing.kind.title).font(.fio(.footnote)).foregroundStyle(.secondary)
                        }
                    }
                    .tint(.primary)
                }
            }
        }
    }
}
