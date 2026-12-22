import FioKit
import SwiftUI

struct WalkView: View {
    let ref: SwitchRef

    @Environment(SiteEditor.self) private var editor
    @Environment(FlowNavigator.self) private var navigator
    @State private var name = ""
    @State private var kind: ThingKind?
    @State private var moveAsk: MoveAsk?
    @State private var roomFor: Thing?
    @FocusState private var nameFocused: Bool

    private struct MoveAsk: Identifiable {
        var thing: Thing
        var code: String
        var id: String { thing.id }
    }

    private var sw: Switch? { editor.site.sw(ref) }
    private var code: String { sw?.code ?? "" }
    private var nextCode: String? {
        editor.progress.nextSwitch(preferring: ref.panelId, skipping: navigator.skipped, besides: ref.switchId)
            .flatMap { editor.site.sw($0)?.code }
    }
    private var trimmed: String { name.trimmingCharacters(in: .whitespacesAndNewlines) }

    private var pendingMatch: PendingThing? {
        let key = FioText.normalize(trimmed)
        return editor.mapping.pending.first { FioText.normalize($0.name) == key }
    }

    private var canAdd: Bool {
        !trimmed.isEmpty && (kind != nil || pendingMatch != nil)
    }

    var body: some View {
        let things = sw?.things ?? []
        Form {
            Section {
                VStack(alignment: .leading, spacing: 6) {
                    Text("\(code) is off").fioHeading(.largeTitle)
                    Text("Add each thing that went dark.").font(.fio(.callout)).foregroundStyle(.secondary)
                }
                .listRowBackground(Color.clear)
            }

            Section {
                HStack {
                    TextField("Name it the way you’d say it", text: $name)
                        .focused($nameFocused)
                        .submitLabel(.done)
                        .onSubmit(add)
                    Button("Add", action: add)
                        .buttonStyle(.borderedProminent)
                        .disabled(!canAdd)
                }
                KindPicker(kind: $kind)
            } footer: {
                if !trimmed.isEmpty, kind == nil, pendingMatch == nil {
                    Text("Is it a socket, a light or an appliance?")
                }
            }

            if !things.isEmpty {
                Section {
                    ForEach(things) { thing in
                        Button {
                            roomFor = thing
                        } label: {
                            HStack(spacing: 12) {
                                Image(systemName: "checkmark.circle.fill").foregroundStyle(Color.fioAccent).font(
                                    .title3)
                                VStack(alignment: .leading, spacing: 2) {
                                    Text(thing.name)
                                    Text(meta(thing)).font(.fio(.footnote)).foregroundStyle(.secondary)
                                }
                                Spacer()
                                Image(systemName: "chevron.right").font(.footnote).foregroundStyle(.tertiary)
                            }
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
                    Text("Tap a thing to add its room.")
                }
            }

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
        .navigationTitle("")
        .navigationBarTitleDisplayMode(.inline)
        .flowChrome()
        .flowBottomBar(hidden: nameFocused) {
            PrimaryButton(things.isEmpty ? "Nothing went dark" : nextCode.map { "Next: \($0)" } ?? "Done") {
                editor.markChecked(ref)
                navigator.pop()
            }
            if things.isEmpty, let nextCode {
                SecondaryButton("Not sure? Skip to \(nextCode)") { navigator.skip(ref) }
            }
        }
        .confirmationDialog(
            moveAsk.map { "\($0.thing.name) is on \($0.code) now" } ?? "",
            isPresented: Binding(get: { moveAsk != nil }, set: { if !$0 { moveAsk = nil } }),
            titleVisibility: .visible,
            presenting: moveAsk
        ) { ask in
            Button("Move it to \(code)") {
                if editor.move(thingID: ask.thing.id, to: ref) { finishAdding() }
            }
            Button("Add another “\(ask.thing.name)”") { addNew() }
            Button("Cancel", role: .cancel) {}
        } message: { _ in
            Text("If it went dark on \(code), it’s fed from here, not from the switch it was on.")
        }
        .sheet(item: $roomFor) { thing in
            RoomPicker(
                site: editor.site,
                current: thing.roomId,
                onPick: { setRoom($0, of: thing) },
                onAdd: { setRoom(editor.addRoom(named: $0), of: thing) }
            )
        }
    }

    private func meta(_ thing: Thing) -> String {
        [thing.kind.title, editor.site.room(id: thing.roomId)?.name].compactMap { $0 }.joined(separator: " · ")
    }

    private func setRoom(_ roomID: String?, of thing: Thing) {
        editor.perform(
            .thingUpdate(
                panelId: ref.panelId, switchId: ref.switchId, thingId: thing.id,
                patch: ThingPatch(roomId: .some(roomID))))
    }

    private func add() {
        guard !trimmed.isEmpty else { return }
        if let pendingMatch {
            if editor.attach(pendingMatch, to: ref) { finishAdding() }
            return
        }
        guard kind != nil else { return }
        if let found = editor.progress.owner(ofThingNamed: trimmed) {
            let (owner, thing) = found
            if owner.switchId == ref.switchId {
                finishAdding()
                return
            }
            moveAsk = MoveAsk(thing: thing, code: editor.site.sw(owner)?.code ?? "another switch")
            return
        }
        addNew()
    }

    private func addNew() {
        guard let kind, !trimmed.isEmpty else { return }
        let thing = Thing(id: FioID.make("thing"), roomId: nil, name: trimmed, kind: kind)
        if editor.perform(editor.site.opsToAdd(thing, to: ref)) {
            finishAdding()
        }
    }

    private func finishAdding() {
        name = ""
        nameFocused = false
    }
}
