import FioKit
import SwiftUI

private struct WayMenu: ViewModifier {
    @Environment(FlowNavigator.self) private var navigator
    let switchTo: FlowStep
    let switchTitle: String
    let switchSymbol: String

    func body(content: Content) -> some View {
        content.toolbar {
            ToolbarItem(placement: .primaryAction) {
                Menu {
                    Button(switchTitle, systemImage: switchSymbol) { navigator.replaceTop(with: switchTo) }
                    Button("See what’s left", systemImage: "checklist") { navigator.push(.review) }
                } label: {
                    Label("More", systemImage: "ellipsis.circle")
                }
            }
        }
    }
}

struct NextSwitchView: View {
    let requested: ModuleRef?

    @Environment(SiteEditor.self) private var editor
    @Environment(FlowNavigator.self) private var navigator
    @State private var picked: ModuleRef?
    @State private var usedRequest = false
    @State private var panelID: String?
    @State private var picking = false

    private var target: ModuleRef? {
        if let picked { return picked }
        if let requested, !usedRequest { return requested }
        return editor.progress.nextSwitch(preferring: panelID)
    }

    var body: some View {
        let progress = editor.progress
        let total = progress.totalCount()
        let mapped = progress.mappedCount()
        let ref = target
        let panel = ref.flatMap { editor.site.panel(id: $0.panelId) }
        let module = ref.flatMap { editor.site.module($0) }
        let finishedPanel = panelChange(to: ref)
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                ProgressHeader(
                    title: "\(mapped) of \(total) switches mapped",
                    detail: total == mapped ? "All done" : "\(total - mapped) to go",
                    value: Double(mapped) / Double(max(1, total))
                )
                if let finishedPanel, let panel {
                    DoneCard(
                        title: "\(finishedPanel.name) is done",
                        text: "Next is \(panel.name). Go to that panel and keep going.")
                } else if let panel, let module {
                    VStack(alignment: .leading, spacing: 6) {
                        Text("Next up").font(.fio(.footnote, .semibold)).foregroundStyle(.secondary).textCase(
                            .uppercase)
                        Text("Switch off \(module.code)").fioHeading(.largeTitle)
                        Text(Position.describe(module, in: panel)).font(.fio(.title3)).foregroundStyle(.secondary)
                    }
                    RowStrip(
                        panel: panel,
                        row: module.row,
                        state: { $0.id == module.id ? .off : editor.state(of: $0) },
                        focus: module.id
                    )
                    StepCard(steps: ["Flip \(module.code) down", "Walk around and note what went dead"])
                } else {
                    DoneCard(
                        title: "Every switch is mapped",
                        text: "Each switch has been switched off and checked. See what’s left, or close.")
                }
            }
            .padding(20)
        }
        .background(Color(.systemGroupedBackground))
        .navigationTitle(panel?.name ?? "Mapping")
        .navigationBarTitleDisplayMode(.inline)
        .flowChrome()
        .modifier(WayMenu(switchTo: .name(nil), switchTitle: "Start at a socket or light", switchSymbol: "lightbulb"))
        .flowBottomBar {
            if finishedPanel != nil, let ref {
                PrimaryButton("Go on with \(panel?.name ?? "the next panel")") { panelID = ref.panelId }
            } else if let ref, let module {
                PrimaryButton("\(module.code) is off, start walking") {
                    usedRequest = true
                    picked = nil
                    panelID = ref.panelId
                    navigator.push(.walk(ref))
                }
                SecondaryButton("Pick a different switch") { picking = true }
            } else {
                PrimaryButton("See what’s left") { navigator.push(.review) }
            }
        }
        .sheet(isPresented: $picking) {
            PickSwitchSheet(site: editor.site, current: ref, state: { editor.state(of: $0) }) { picked = $0 }
        }
        .onAppear {
            if panelID == nil { panelID = ref?.panelId }
        }
    }

    private func panelChange(to ref: ModuleRef?) -> Panel? {
        guard let ref, let panelID, ref.panelId != panelID, picked == nil else { return nil }
        guard let previous = editor.site.panel(id: panelID), editor.progress.totalCount(in: previous) > 0 else {
            return nil
        }
        return previous
    }
}

private struct DoneCard: View {
    let title: String
    let text: String

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Image(systemName: "checkmark.seal.fill").font(.largeTitle).foregroundStyle(Color.fioAccent)
            Text(title).fioHeading(.title2)
            Text(text).font(.fio(.body)).foregroundStyle(.secondary)
        }
        .padding(18)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(
            Color(.secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 18, style: .continuous))
    }
}

private struct PickSwitchSheet: View {
    let site: Site
    let state: (Module) -> SwitchState
    let onPick: (ModuleRef) -> Void

    @Environment(\.dismiss) private var dismiss
    @State private var selection: ModuleRef?

    init(
        site: Site, current: ModuleRef?, state: @escaping (Module) -> SwitchState, onPick: @escaping (ModuleRef) -> Void
    ) {
        self.site = site
        self.state = state
        self.onPick = onPick
        _selection = State(initialValue: current)
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    SwitchPicker(site: site, selection: $selection, state: state)
                    if let selection, let module = site.module(selection), let panel = site.panel(id: selection.panelId)
                    {
                        Text("\(module.code) · \(Position.words(module, in: panel))")
                            .font(.fio(.subheadline, .semibold))
                    }
                }
                .padding(20)
            }
            .background(Color(.systemGroupedBackground))
            .navigationTitle("Pick a switch")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Use this one") {
                        if let selection { onPick(selection) }
                        dismiss()
                    }
                    .disabled(selection == nil)
                }
            }
        }
        .presentationDetents([.height(300), .large])
        .presentationBackground(Color(.systemGroupedBackground))
    }
}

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
    @State private var kind: PointKind?
    @State private var roomID: String?
    @State private var hunch: ModuleRef?
    @State private var showsHunch = false
    @State private var choosingRoom = false

    init(prefill: PendingThing?) {
        _thingID = State(initialValue: prefill?.id ?? FioID.make("pt"))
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
            Section("It’s a") {
                KindPicker(kind: $kind)
            }
            Section {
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
                        if let hunch, let module = editor.site.module(hunch),
                            let panel = editor.site.panel(id: hunch.panelId)
                        {
                            Text("Start with \(module.code) · \(Position.words(module, in: panel))")
                                .font(.fio(.subheadline, .semibold))
                        }
                    }
                    .padding(.vertical, 8)
                } label: {
                    Text("Have a hunch which switch it is?").font(.fio(.body, .medium))
                }
            } footer: {
                Text("Optional. Without one, fio starts with the switches that aren’t mapped yet, in panel order.")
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
        navigator.push(.flip(thing, hunch: hunch))
    }
}

struct FlipView: View {
    let thing: PendingThing
    let hunch: ModuleRef?

    @Environment(SiteEditor.self) private var editor
    @Environment(FlowNavigator.self) private var navigator
    @State private var order: [ModuleRef] = []
    @State private var attempt = 0
    @State private var outcome: Outcome?

    private enum Outcome: Equatable {
        case found(ModuleRef)
        case bigSwitch(ModuleRef)
        case notFound
    }

    private var current: ModuleRef? { attempt < order.count ? order[attempt] : nil }

    var body: some View {
        let ref = current
        let module = ref.flatMap { editor.site.module($0) }
        let panel = ref.flatMap { editor.site.panel(id: $0.panelId) }
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                ProgressHeader(
                    title: thing.name,
                    detail: "Try \(min(attempt + 1, max(1, order.count)))",
                    value: Double(min(attempt + 1, order.count)) / Double(max(1, order.count))
                )
                switch outcome {
                case .found(let found):
                    let code = editor.site.module(found)?.code ?? ""
                    OutcomeCard(
                        symbol: "checkmark.circle.fill", title: "Found it",
                        text: "\(code) feeds “\(thing.name)”. Switch \(code) back on.")
                case .bigSwitch(let found):
                    let code = editor.site.module(found)?.code ?? ""
                    OutcomeCard(
                        symbol: "exclamationmark.circle.fill", title: "\(code) switches off a lot at once",
                        text:
                            "It’s a bigger switch that protects others, so it isn’t the answer. Switch \(code) back on. “\(thing.name)” stays on your list."
                    )
                case .notFound:
                    OutcomeCard(
                        symbol: "questionmark.circle.fill", title: "No switch turned it off",
                        text:
                            "“\(thing.name)” stays on your list, so you can try again later. It may be on another panel, or have no power."
                    )
                case nil:
                    if let module, let panel {
                        VStack(alignment: .leading, spacing: 6) {
                            Text("Switch off \(module.code)").fioHeading(.largeTitle)
                            Text(Position.describe(module, in: panel)).font(.fio(.title3)).foregroundStyle(.secondary)
                        }
                        RowStrip(
                            panel: panel,
                            row: module.row,
                            state: { $0.id == module.id ? .off : .dimmed },
                            focus: module.id
                        )
                        StepCard(steps: ["Flip \(module.code) down", "Check “\(thing.name)”"])
                        Text("Is “\(thing.name)” off now?").fioHeading(.title2)
                    }
                }
            }
            .padding(20)
        }
        .background(Color(.systemGroupedBackground))
        .navigationTitle("Start at a thing")
        .navigationBarTitleDisplayMode(.inline)
        .flowChrome()
        .flowBottomBar {
            switch outcome {
            case .found:
                PrimaryButton("Check another thing", action: another)
                SecondaryButton("See what’s left") { navigator.push(.review) }
            case .bigSwitch, .notFound:
                PrimaryButton("Start over") {
                    attempt = 0
                    outcome = nil
                }
                SecondaryButton("See what’s left") { navigator.push(.review) }
            case nil:
                PrimaryButton("Yes, it’s off") { yes(ref, module) }
                SecondaryButton("No, still on", action: no)
                if let module {
                    Text("If it’s still on, switch \(module.code) back on and fio shows the next one.")
                        .font(.fio(.footnote))
                        .foregroundStyle(.secondary)
                        .multilineTextAlignment(.center)
                }
            }
        }
        .onAppear {
            if order.isEmpty {
                order = editor.progress.flipOrder(hunch: hunch)
                if order.isEmpty { outcome = .notFound }
            }
        }
    }

    private func yes(_ ref: ModuleRef?, _ module: Module?) {
        guard let ref, let module else { return }
        guard module.type.isMappable else {
            outcome = .bigSwitch(ref)
            return
        }
        let latest = editor.pending(thing.id) ?? thing
        if editor.attach(latest, to: ref) { outcome = .found(ref) }
    }

    private func no() {
        attempt += 1
        if attempt >= order.count { outcome = .notFound }
    }

    private func another() {
        navigator.pop()
        if case .name = navigator.path.last {
            navigator.replaceTop(with: .name(nil))
        } else {
            navigator.push(.name(nil))
        }
    }
}

private struct OutcomeCard: View {
    let symbol: String
    let title: String
    let text: String

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Image(systemName: symbol).font(.largeTitle).foregroundStyle(Color.fioAccent)
            Text(title).fioHeading(.title2)
            Text(text).font(.fio(.body)).foregroundStyle(.secondary)
        }
        .padding(18)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(
            Color(.secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 18, style: .continuous))
    }
}
