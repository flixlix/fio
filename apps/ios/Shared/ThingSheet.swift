import FioKit
import SwiftUI

struct ThingSheet: View {
    let thing: Thing
    let site: Site

    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    @State private var edits: ThingEdits
    @State private var choosingRoom = false
    @State private var confirmsRemoval = false
    @State private var failed = false

    init(thing: Thing, site: Site) {
        self.thing = thing
        self.site = site
        _edits = State(initialValue: ThingEdits(thing, in: site))
    }

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    TextField("Name", text: $edits.name)
                        .textInputAutocapitalization(.sentences)
                    KindPicker(kind: Binding(get: { edits.kind }, set: { edits.kind = $0 ?? edits.kind }))
                    Button {
                        choosingRoom = true
                    } label: {
                        LabeledContent("Room") {
                            HStack(spacing: 8) {
                                Text(edits.room?.name ?? "No room")
                                Image(systemName: "chevron.right").font(.footnote.weight(.semibold))
                                    .foregroundStyle(.tertiary)
                                    .accessibilityHidden(true)
                            }
                        }
                    }
                    .tint(.primary)
                }
                Section {
                    Button("Remove", role: .destructive) { confirmsRemoval = true }
                        .confirmationDialog(
                            "Remove \(thing.name)?", isPresented: $confirmsRemoval, titleVisibility: .visible
                        ) {
                            Button("Remove", role: .destructive) { perform(site.opsToRemove(thingID: thing.id)) }
                        }
                }
            }
            .navigationTitle(thing.name)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Save") { perform(edits.ops) }.disabled(!edits.canSave)
                }
            }
            .sheet(isPresented: $choosingRoom) {
                RoomPicker(
                    site: site, current: edits.room?.id, onPick: { edits.put(inRoom: $0) },
                    onAdd: { edits.put(inNewRoom: $0) })
            }
            .alert("That didn’t save. Try again.", isPresented: $failed) {
                Button("OK", role: .cancel) {}
            }
        }
        .presentationDetents([.medium, .large])
    }

    private func perform(_ ops: [SiteOp]) {
        Task {
            if await model.perform(ops) {
                dismiss()
            } else {
                failed = true
            }
        }
    }
}
