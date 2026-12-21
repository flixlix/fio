import FioKit
import SwiftUI

struct WalkView: View {
    let ref: ModuleRef

    @Environment(SiteEditor.self) private var editor
    @Environment(FlowNavigator.self) private var navigator
    @State private var name = ""
    @State private var kind: PointKind?
    @State private var moveAsk: MoveAsk?
    @State private var roomFor: Point?
    @FocusState private var nameFocused: Bool

    private struct MoveAsk: Identifiable {
        var point: Point
        var from: ModuleRef
        var code: String
        var id: String { point.id }
    }

    private var module: Module? { editor.site.module(ref) }
    private var code: String { module?.code ?? "" }
    private var trimmed: String { name.trimmingCharacters(in: .whitespacesAndNewlines) }

    private var pendingMatch: PendingThing? {
        let key = FioText.normalize(trimmed)
        return editor.mapping.pending.first { FioText.normalize($0.name) == key }
    }

    private var canAdd: Bool {
        !trimmed.isEmpty && (kind != nil || pendingMatch != nil)
    }

    var body: some View {
        let points = module?.points ?? []
        Form {
            Section {
                VStack(alignment: .leading, spacing: 6) {
                    HStack(spacing: 8) {
                        Circle().fill(Color.fioAccent).frame(width: 10, height: 10)
                        Text("Switched off").font(.fio(.footnote, .semibold)).foregroundStyle(.secondary).textCase(
                            .uppercase)
                    }
                    Text(code).font(.fio(.largeTitle, .semibold, mono: true))
                    Text("Walk around. Add each thing that went dead.").font(.fio(.callout)).foregroundStyle(.secondary)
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
            } header: {
                Text("What went dead?")
            } footer: {
                if !trimmed.isEmpty, kind == nil, pendingMatch == nil {
                    Text("Is it a socket, a light or an appliance?")
                }
            }

            if !editor.mapping.pending.isEmpty {
                Section("Named before, not on a switch yet") {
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

            if !points.isEmpty {
                Section {
                    ForEach(points) { point in
                        Button {
                            roomFor = point
                        } label: {
                            HStack(spacing: 12) {
                                Image(systemName: "checkmark.circle.fill").foregroundStyle(Color.fioAccent).font(
                                    .title3)
                                VStack(alignment: .leading, spacing: 2) {
                                    Text(point.name)
                                    Text(meta(point)).font(.fio(.footnote)).foregroundStyle(.secondary)
                                }
                                Spacer()
                                Image(systemName: "chevron.right").font(.footnote).foregroundStyle(.tertiary)
                            }
                        }
                        .tint(.primary)
                    }
                    .onDelete { offsets in
                        let ids = offsets.map { points[$0].id }
                        editor.perform(
                            ids.map { SiteOp.pointRemove(panelId: ref.panelId, moduleId: ref.moduleId, pointId: $0) })
                    }
                } header: {
                    Text("Dead on \(code) · \(points.count)")
                } footer: {
                    Text("Tap a thing to add its room. Room is optional. Swipe left to remove one.")
                }
            }
        }
        .navigationTitle(code)
        .navigationBarTitleDisplayMode(.inline)
        .flowChrome()
        .flowBottomBar {
            PrimaryButton(
                points.isEmpty ? "Nothing went dead, switch \(code) back on" : "Done with \(code), switch it back on"
            ) {
                editor.markChecked(ref)
                navigator.pop()
            }
        }
        .confirmationDialog(
            moveAsk.map { "\($0.point.name) is on \($0.code) now" } ?? "",
            isPresented: Binding(get: { moveAsk != nil }, set: { if !$0 { moveAsk = nil } }),
            titleVisibility: .visible,
            presenting: moveAsk
        ) { ask in
            Button("Move it to \(code)") {
                if editor.move(pointID: ask.point.id, from: ask.from, to: ref) { name = "" }
            }
            Button("Add another “\(ask.point.name)”") { addNew() }
            Button("Cancel", role: .cancel) {}
        } message: { _ in
            Text("If it went dead on \(code), it’s fed from here, not from the switch it was on.")
        }
        .sheet(item: $roomFor) { point in
            RoomPicker(
                site: editor.site,
                current: point.roomId,
                onPick: { setRoom($0, of: point) },
                onAdd: { setRoom(editor.addRoom(named: $0), of: point) }
            )
        }
    }

    private func meta(_ point: Point) -> String {
        [point.kind.title, editor.site.room(id: point.roomId)?.name].compactMap { $0 }.joined(separator: " · ")
    }

    private func setRoom(_ roomID: String?, of point: Point) {
        editor.perform(
            .pointUpdate(
                panelId: ref.panelId, moduleId: ref.moduleId, pointId: point.id,
                patch: PointPatch(roomId: .some(roomID))))
    }

    private func add() {
        guard !trimmed.isEmpty else { return }
        if let pendingMatch {
            if editor.attach(pendingMatch, to: ref) { name = "" }
            return
        }
        guard kind != nil else { return }
        if let found = editor.progress.owner(ofPointNamed: trimmed) {
            let (owner, point) = found
            if owner.moduleId == ref.moduleId {
                name = ""
                return
            }
            moveAsk = MoveAsk(point: point, from: owner, code: editor.site.module(owner)?.code ?? "another switch")
            return
        }
        addNew()
    }

    private func addNew() {
        guard let kind, !trimmed.isEmpty else { return }
        let point = Point(id: FioID.make("pt"), roomId: nil, name: trimmed, kind: kind)
        if editor.perform(.pointAdd(panelId: ref.panelId, moduleId: ref.moduleId, points: [point])) {
            name = ""
            nameFocused = false
        }
    }
}
