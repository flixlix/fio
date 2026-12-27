import FioKit
import SwiftUI

struct AddedThingsSection: View {
    let things: [Thing]
    let code: String
    let onTap: (Thing) -> Void

    @Environment(SiteEditor.self) private var editor

    var body: some View {
        Section {
            ForEach(things) { thing in
                Button {
                    onTap(thing)
                } label: {
                    AddedThingRow(thing: thing, room: editor.site.room(id: thing.roomId)?.name)
                }
                .tint(.primary)
            }
            .onDelete { offsets in
                for id in offsets.map({ things[$0].id }) {
                    editor.perform(editor.site.opsToRemove(thingID: id))
                }
            }
        } header: {
            Text("On \(code)")
        } footer: {
            Text("Tap a thing to set its room.")
        }
    }
}
