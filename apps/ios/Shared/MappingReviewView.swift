import FioKit
import SwiftUI

struct MappingReviewView: View {
    @Environment(AppModel.self) private var model
    @Environment(SiteEditor.self) private var editor
    @Environment(FlowNavigator.self) private var navigator

    var body: some View {
        let progress = editor.progress
        let total = progress.totalCount()
        let mapped = progress.mappedCount()
        let open = progress.open
        let left = total - mapped
        List {
            Section {
                VStack(alignment: .leading, spacing: 6) {
                    Text("\(mapped) of \(total) switches mapped").fioHeading(.title2)
                    Text(summary(left: left)).font(.fio(.callout)).foregroundStyle(.secondary)
                }
                .listRowBackground(Color.clear)
            }
            ForEach(Array(open.enumerated()), id: \.offset) { _, item in
                Section {
                    card(item)
                }
            }
        }
        .navigationTitle("What’s left")
        .navigationBarTitleDisplayMode(.inline)
        .flowChrome()
        .flowBottomBar {
            PrimaryButton("Done") { model.flow = nil }
        }
    }

    private func summary(left: Int) -> String {
        switch left {
        case 0: "Every switch is mapped."
        case 1: "One left. It often feeds something outside or rarely used."
        default: "\(left) left. They often feed something outside or rarely used."
        }
    }

    @ViewBuilder
    private func card(_ item: Mapping.Open) -> some View {
        switch item {
        case .notChecked(let ref, let code):
            OpenCard(
                title: "\(code) isn’t checked yet", text: "Switch it off and note what goes dark.",
                action: "Map \(code)"
            ) {
                navigator.push(.nextSwitch(ref))
            }
        case .nothingAttached(let ref, let code):
            OpenCard(
                title: "\(code) has nothing attached",
                text: "Nothing went dark when you tried it. Check outside, the garage and the attic.",
                action: "Map \(code) again"
            ) {
                navigator.push(.nextSwitch(ref))
            }
        case .thingWithoutSwitch(let thing):
            OpenCard(
                title: "\(thing.name) isn’t on a switch yet", text: "You named it, but its switch hasn’t been found.",
                action: "Find its switch"
            ) {
                navigator.push(.flip(thing, hunch: nil))
            }
            .swipeActions {
                Button("Forget", role: .destructive) { editor.forget(thing.id) }
            }
        }
    }
}

private struct OpenCard: View {
    let title: String
    let text: String
    let action: String
    let perform: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(title).font(.fio(.headline, .semibold))
            Text(text).font(.fio(.callout)).foregroundStyle(.secondary)
            Button(action, action: perform)
                .font(.fio(.body, .medium))
                .buttonStyle(.borderless)
        }
        .padding(.vertical, 4)
    }
}

struct NameThingView: View {
    @Environment(SiteEditor.self) private var editor
    @Environment(FlowNavigator.self) private var navigator

    @State private var thingID: String
    @State private var name: String
    @State private var kind: ThingKind?
    @State private var roomID: String?
    @State private var hunch: SwitchRef?
    @State private var showsHunch = false
    @State private var choosingRoom = false

    init(prefill: PendingThing?) {
        _thingID = State(initialValue: prefill?.id ?? FioID.make("thing"))
        _name = State(initialValue: prefill?.name ?? "")
        _kind = State(initialValue: prefill?.kind)
        _roomID = State(initialValue: prefill?.roomId)
    }

    private var trimmed: String { name.trimmingCharacters(in: .whitespacesAndNewlines) }

    var body: some View {
        let earlier = editor.mapping.pending.filter { $0.id != thingID }
        Form {
            Section("What are you checking?") {
                TextField("Name it the way you’d say it", text: $name)
                if trimmed.isEmpty, !earlier.isEmpty {
                    ForEach(earlier.prefix(5)) { thing in
                        Button {
                            thingID = thing.id
                            name = thing.name
                            kind = thing.kind
                            roomID = thing.roomId
                        } label: {
                            LabeledContent(thing.name, value: thing.kind.title)
                        }
                        .tint(.primary)
                    }
                }
            }
            Section {
                KindPicker(kind: $kind)
                if !trimmed.isEmpty, kind == nil {
                    Text("Is it a socket, a light or an appliance?").foregroundStyle(.secondary)
                }
                Button {
                    choosingRoom = true
                } label: {
                    LabeledContent("Room") {
                        Text(editor.site.room(id: roomID)?.name ?? "Optional")
                    }
                }
                .tint(.primary)
            }
            Section {
                DisclosureGroup(isExpanded: $showsHunch) {
                    VStack(alignment: .leading, spacing: 12) {
                        SwitchPicker(site: editor.site, selection: $hunch, state: { editor.state(of: $0) })
                        if let hunch, let sw = editor.site.sw(hunch),
                            let panel = editor.site.panel(id: hunch.panelId)
                        {
                            Text("Start with \(sw.code) · \(Position.words(sw, in: panel))")
                                .font(.fio(.subheadline, .semibold))
                        }
                    }
                    .padding(.vertical, 8)
                } label: {
                    Text("I have a hunch which switch it is").font(.fio(.body, .medium))
                }
            }
        }
        .navigationTitle("Start at a thing")
        .navigationBarTitleDisplayMode(.inline)
        .flowChrome()
        .modifier(
            WayMenu(switchTo: .nextSwitch(nil), switchTitle: "Start at the panel", switchSymbol: "square.grid.3x2")
        )
        .flowBottomBar {
            PrimaryButton("Go to the panel", action: go)
                .disabled(trimmed.isEmpty || kind == nil)
        }
        .onChange(of: name) {
            if let room = editor.site.roomNamed(in: name) { roomID = room.id }
        }
        .onAppear {
            let rooms = editor.site.floors.flatMap(\.rooms)
            guard trimmed.isEmpty, roomID == nil else { return }
            roomID = rooms.count == 1 ? rooms[0].id : editor.site.room(id: navigator.lastRoomID)?.id
        }
        .sheet(isPresented: $choosingRoom) {
            RoomPicker(
                site: editor.site,
                current: roomID,
                onPick: { roomID = $0 },
                onAdd: { roomID = editor.addRoom(named: $0) }
            )
        }
    }

    private func go() {
        guard let kind, !trimmed.isEmpty else { return }
        let thing = PendingThing(id: thingID, name: trimmed, kind: kind, roomId: roomID)
        editor.remember(thing)
        navigator.lastRoomID = roomID
        navigator.push(.flip(thing, hunch: hunch))
    }
}
