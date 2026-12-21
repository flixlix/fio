import FioKit
import SwiftUI

struct StartView: View {
    @Environment(SiteEditor.self) private var editor
    @Environment(FlowNavigator.self) private var navigator

    @State private var home = ""
    @State private var panelName = ""
    @State private var roomID: String?
    @State private var panelID: String?
    @State private var choosingRoom = false
    @State private var loaded = false

    private var trimmedHome: String { home.trimmingCharacters(in: .whitespacesAndNewlines) }
    private var trimmedPanel: String { panelName.trimmingCharacters(in: .whitespacesAndNewlines) }

    var body: some View {
        Form {
            Section {
                LeadText(
                    "Describe the panel in about 2 minutes. Then switch the switches off one at a time and note what goes dark."
                )
            }
            Section("Home") {
                TextField("Name of your home", text: $home)
                    .textInputAutocapitalization(.words)
            }
            Section("What are you mapping first?") {
                choice("Electrical panel", detail: "Breakers, RCDs, main switch", selected: true)
                choice("Network cabinet", detail: "Patch ports, PoE · comes later", selected: false)
                    .disabled(true)
            }
            Section {
                TextField("Main panel", text: $panelName)
                    .textInputAutocapitalization(.sentences)
                Button {
                    choosingRoom = true
                } label: {
                    LabeledContent("Where is it?") {
                        Text(editor.site.room(id: roomID)?.name ?? "Optional")
                    }
                }
                .tint(.primary)
            } header: {
                Text("Panel")
            } footer: {
                Text("The room is optional.")
            }
        }
        .navigationTitle(editor.site.panels.isEmpty ? "New panel" : "Another panel")
        .flowChrome()
        .flowBottomBar {
            PrimaryButton("Continue", action: next)
                .disabled(trimmedHome.isEmpty || trimmedPanel.isEmpty)
        }
        .sheet(isPresented: $choosingRoom) {
            RoomPicker(
                site: editor.site,
                current: roomID,
                onPick: { roomID = $0 },
                onAdd: { roomID = editor.addRoom(named: $0) }
            )
        }
        .onAppear(perform: load)
    }

    private func choice(_ title: String, detail: String, selected: Bool) -> some View {
        HStack {
            VStack(alignment: .leading, spacing: 2) {
                Text(title).font(.fio(.body, .medium))
                Text(detail).font(.fio(.footnote)).foregroundStyle(.secondary)
            }
            Spacer()
            if selected {
                Image(systemName: "checkmark").foregroundStyle(Color.fioAccent)
            }
        }
        .accessibilityElement(children: .combine)
        .accessibilityAddTraits(selected ? .isSelected : [])
    }

    private func load() {
        guard !loaded else { return }
        loaded = true
        home = editor.site.name
        let count = editor.site.panels.count
        panelName = count == 0 ? "Main panel" : "Panel \(Codes.panelLetter(at: count))"
    }

    private func next() {
        var ops: [SiteOp] = [.siteRename(name: trimmedHome)]
        let id: String
        if let panelID, editor.site.panel(id: panelID) != nil {
            id = panelID
            ops.append(.panelUpdate(panelId: id, patch: PanelPatch(name: trimmedPanel, roomId: .some(roomID))))
        } else {
            let panel = Panel(
                id: FioID.make("panel"), name: trimmedPanel, roomId: roomID, rowCount: 3, unitsPerRow: 12, modules: [])
            id = panel.id
            ops.append(.panelAdd(panel: panel))
        }
        guard editor.perform(ops) else { return }
        panelID = id
        if editor.isDraft { editor.commit() }
        navigator.push(.size(panelID: id))
    }
}

struct PanelSizeView: View {
    let panelID: String

    @Environment(SiteEditor.self) private var editor
    @Environment(FlowNavigator.self) private var navigator
    @State private var rows = 3
    @State private var slots = 12
    @State private var loaded = false

    var body: some View {
        Form {
            Section {
                LeadText(
                    "Count the rows of devices, then the slots in one row. A normal breaker is one slot wide (17.5 mm)."
                )
            }
            Section {
                Stepper(value: $rows, in: 1...12) {
                    LabeledContent("Rows", value: "\(rows)")
                }
                Stepper(value: $slots, in: 4...24) {
                    LabeledContent("Slots per row", value: "\(slots)")
                }
            } footer: {
                Text("Most home panels have 12 slots per row.")
            }
            Section("Preview") {
                SizePreview(rows: rows, slots: slots)
                    .listRowInsets(EdgeInsets(top: 12, leading: 12, bottom: 12, trailing: 12))
            }
        }
        .navigationTitle("Panel size")
        .flowChrome()
        .flowBottomBar {
            PrimaryButton("Next: what’s in each row", action: next)
        }
        .onAppear(perform: load)
    }

    private func load() {
        guard !loaded, let panel = editor.site.panel(id: panelID) else { return }
        loaded = true
        rows = min(12, max(1, panel.rowCount))
        slots = min(24, max(4, panel.unitsPerRow))
    }

    private func next() {
        guard editor.perform(.panelUpdate(panelId: panelID, patch: PanelPatch(rowCount: rows, unitsPerRow: slots)))
        else { return }
        navigator.push(.fill(panelID: panelID, row: 1))
    }
}

private struct SizePreview: View {
    let rows: Int
    let slots: Int

    var body: some View {
        VStack(spacing: 4) {
            ForEach(1...rows, id: \.self) { _ in
                HStack(spacing: 2) {
                    ForEach(0..<slots, id: \.self) { _ in
                        RoundedRectangle(cornerRadius: 2, style: .continuous)
                            .fill(Color(.systemBackground))
                            .frame(height: 14)
                    }
                }
                .padding(4)
                .background(Color(.tertiarySystemFill), in: RoundedRectangle(cornerRadius: 6, style: .continuous))
            }
        }
        .animation(.snappy, value: rows)
        .animation(.snappy, value: slots)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(plural(rows, "row")) of \(slots) slots")
    }
}

struct FillRowView: View {
    let panelID: String
    let row: Int

    @Environment(SiteEditor.self) private var editor
    @Environment(FlowNavigator.self) private var navigator
    @State private var selectedID: String?

    private var panel: Panel? { editor.site.panel(id: panelID) }

    var body: some View {
        Group {
            if let panel {
                content(panel, RowFill(panel: panel, letter: editor.site.letter(ofPanel: panelID)))
            } else {
                ContentUnavailableView("Panel not found", systemImage: "square.grid.3x2")
            }
        }
        .navigationTitle("Fill row \(row)")
        .flowChrome()
    }

    private func content(_ panel: Panel, _ fill: RowFill) -> some View {
        let modules = fill.modules(inRow: row)
        let selected = modules.first { $0.id == selectedID } ?? modules.last
        let free = fill.freeUnits(inRow: row)
        return ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                Text("Left to right. Each tap adds the next switch, numbered for you, with its usual width.")
                    .font(.fio(.callout))
                    .foregroundStyle(.secondary)

                VStack(alignment: .leading, spacing: 8) {
                    HStack(alignment: .firstTextBaseline) {
                        Text(Position.stepper(row, of: panel.rowCount)).font(.fio(.headline, .semibold))
                        Spacer()
                        Text("\(fill.usedUnits(inRow: row)) of \(panel.unitsPerRow) slots · next is \(fill.nextCode)")
                            .font(.fio(.footnote))
                            .foregroundStyle(.secondary)
                            .monospacedDigit()
                    }
                    RowStrip(
                        panel: panel,
                        row: row,
                        state: { $0.id == selected?.id ? .off : .todo },
                        focus: selected?.id,
                        onTap: { selectedID = $0.id }
                    )
                }

                if let selected {
                    WidthCard(
                        module: selected,
                        range: fill.allowedUnits(for: selected),
                        rowIsFull: free == 0,
                        onUnits: { units in
                            editor.perform(
                                .moduleUpdate(panelId: panelID, moduleId: selected.id, patch: ModulePatch(units: units))
                            )
                        },
                        onRemove: {
                            if editor.perform(.moduleRemove(panelId: panelID, moduleIds: [selected.id])) {
                                selectedID = nil
                            }
                        }
                    )
                }

                LazyVGrid(columns: [GridItem(.adaptive(minimum: 96), spacing: 10)], spacing: 10) {
                    ForEach(palette(panel), id: \.self) { type in
                        PaletteTile(type: type) { add(type, fill) }
                            .disabled(!fill.canAdd(type, row: row))
                    }
                }

                if free > 0 {
                    SecondaryButton(fillTitle(fill)) {
                        let added = fill.fillRest(row: row)
                        if editor.perform(.moduleAdd(panelId: panelID, modules: added)) { selectedID = added.last?.id }
                    }
                } else {
                    Label("Row \(row) is full.", systemImage: "checkmark.circle")
                        .font(.fio(.subheadline))
                        .foregroundStyle(.secondary)
                }
            }
            .padding(20)
        }
        .background(Color(.systemGroupedBackground))
        .flowBottomBar {
            PrimaryButton(row < panel.rowCount ? "Next row" : "Next: rooms") {
                navigator.push(row < panel.rowCount ? .fill(panelID: panelID, row: row + 1) : .rooms)
            }
        }
    }

    private func palette(_ panel: Panel) -> [ModuleType] {
        let hasMain = panel.modules.contains { $0.type == .main }
        return hasMain ? [.breaker, .rcd, .other] : [.breaker, .rcd, .main, .other]
    }

    private func add(_ type: ModuleType, _ fill: RowFill) {
        let module = fill.make(type, row: row)
        if editor.perform(.moduleAdd(panelId: panelID, modules: [module])) { selectedID = module.id }
    }

    private func fillTitle(_ fill: RowFill) -> String {
        let codes = Codes.nextCodes(
            fill.panel.modules.map(\.code), prefix: fill.letter, count: fill.freeUnits(inRow: row))
        guard let first = codes.first, let last = codes.last else { return "Fill the rest with breakers" }
        return first == last
            ? "Fill the rest with a breaker (\(first))" : "Fill the rest with breakers (\(first)–\(last))"
    }
}

private struct PaletteTile: View {
    let type: ModuleType
    let action: () -> Void

    @Environment(\.isEnabled) private var isEnabled

    var body: some View {
        Button(action: action) {
            VStack(alignment: .leading, spacing: 8) {
                RoundedRectangle(cornerRadius: 4, style: .continuous)
                    .strokeBorder(Color.primary, lineWidth: 1.5)
                    .frame(width: CGFloat(Codes.defaultUnits(type)) * 12 + 4, height: 22)
                Text(type.title).font(.fio(.body, .semibold))
                Text(detail).font(.fio(.footnote)).foregroundStyle(.secondary).lineLimit(1)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(12)
            .background(
                Color(.secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 14, style: .continuous)
            )
            .opacity(isEnabled ? 1 : 0.45)
        }
        .buttonStyle(.plain)
        .accessibilityLabel("Add \(type.title)")
    }

    private var detail: String {
        switch type {
        case .other: "Timer, surge…"
        default: plural(Codes.defaultUnits(type), "slot")
        }
    }
}

private struct WidthCard: View {
    let module: Module
    let range: ClosedRange<Int>
    let rowIsFull: Bool
    let onUnits: (Int) -> Void
    let onRemove: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text("\(module.code) · \(module.type.title)").font(.fio(.headline, .semibold))
                    Text(module.units == 1 ? "One slot wide" : "As wide as \(module.units) breakers")
                        .font(.fio(.footnote))
                        .foregroundStyle(.secondary)
                }
                Spacer()
                Stepper(
                    "Width",
                    value: Binding(get: { module.units }, set: { onUnits($0) }),
                    in: range
                )
                .labelsHidden()
            }
            if rowIsFull, module.units == range.upperBound {
                Text("The row is full, so \(module.code) can’t get wider. Remove a switch to make room.")
                    .font(.fio(.footnote))
                    .foregroundStyle(.secondary)
            }
            Button(role: .destructive, action: onRemove) {
                Label("Remove \(module.code)", systemImage: "trash")
                    .font(.fio(.subheadline, .medium))
            }
            .buttonStyle(.borderless)
        }
        .padding(16)
        .background(
            Color(.secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 16, style: .continuous)
        )
        .overlay {
            RoundedRectangle(cornerRadius: 16, style: .continuous).strokeBorder(Color.fioAccent, lineWidth: 2)
        }
    }
}

struct RoomsSetupView: View {
    @Environment(SiteEditor.self) private var editor
    @Environment(FlowNavigator.self) private var navigator

    @State private var renamingFloorID: String?
    @State private var addingFloor = false
    @State private var floorName = ""

    var body: some View {
        Form {
            Section {
                LeadText(
                    "Which rooms are there? Only rooms with lights, sockets or appliances. Type to search, or add your own name. You can skip this."
                )
            }
            ForEach(editor.site.floors) { floor in
                Section {
                    ForEach(floor.rooms) { room in
                        Text(room.name)
                    }
                    .onDelete { offsets in
                        let ids = offsets.map { floor.rooms[$0].id }
                        editor.perform(ids.map { SiteOp.roomRemove(roomId: $0) })
                    }
                    SearchOrAddField(
                        prompt: "Add a room",
                        suggestions: suggestions(for: floor),
                        addLabel: { "Add “\($0)” as a room" },
                        onPick: { editor.addRoom(named: $0, toFloor: floor.id) }
                    )
                } header: {
                    HStack {
                        Text(floor.name)
                        Spacer()
                        Button("Rename") {
                            floorName = floor.name
                            renamingFloorID = floor.id
                        }
                        .font(.fio(.footnote, .medium))
                        .textCase(nil)
                    }
                }
            }
            Section {
                Button {
                    floorName = ""
                    addingFloor = true
                } label: {
                    Label("Add a floor", systemImage: "plus")
                }
            }
        }
        .navigationTitle("Rooms")
        .navigationBarTitleDisplayMode(.inline)
        .flowChrome()
        .flowBottomBar {
            PrimaryButton("Start mapping") { navigator.push(.choose) }
        }
        .alert(
            "Rename floor",
            isPresented: Binding(get: { renamingFloorID != nil }, set: { if !$0 { renamingFloorID = nil } })
        ) {
            TextField("Name", text: $floorName)
            Button("Save") {
                let name = floorName.trimmingCharacters(in: .whitespacesAndNewlines)
                if let id = renamingFloorID, !name.isEmpty { editor.perform(.floorRename(floorId: id, name: name)) }
                renamingFloorID = nil
            }
            Button("Cancel", role: .cancel) { renamingFloorID = nil }
        }
        .alert("Add a floor", isPresented: $addingFloor) {
            TextField("Name", text: $floorName)
            Button("Add") {
                let name = floorName.trimmingCharacters(in: .whitespacesAndNewlines)
                if !name.isEmpty {
                    editor.perform(.floorAdd(floor: Floor(id: FioID.make("floor"), name: name, rooms: [])))
                }
            }
            Button("Cancel", role: .cancel) {}
        }
        .onAppear { editor.ensureFloor() }
    }

    private func suggestions(for floor: Floor) -> [String] {
        let here = Set(floor.rooms.map { FioText.normalize($0.name) })
        return editor.site.roomNames.filter { !here.contains(FioText.normalize($0)) }
    }
}

struct ChooseWayView: View {
    @Environment(SiteEditor.self) private var editor
    @Environment(FlowNavigator.self) private var navigator

    var body: some View {
        let progress = editor.progress
        let total = progress.totalCount()
        let mapped = progress.mappedCount()
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                if mapped > 0 {
                    ProgressHeader(
                        title: "\(mapped) of \(total) switches mapped", detail: "\(total - mapped) to go",
                        value: Double(mapped) / Double(max(1, total)))
                } else if let panel = editor.site.panels.last {
                    Text("\(panel.name) is ready").font(.fio(.subheadline, .medium)).foregroundStyle(.secondary)
                }
                Text("How do you want to find out what each switch does?")
                    .fioHeading(.title2)

                if total == 0 {
                    Text("This panel has no switches yet. Add them on the Panel tab first.")
                        .font(.fio(.callout))
                        .foregroundStyle(.secondary)
                } else {
                    WayCard(
                        title: "Start at the panel",
                        text:
                            "Switch one switch off, walk around and note everything that went dark. Then the next one.",
                        tag: "Best for the whole home · easier with two",
                        symbol: "square.grid.3x2"
                    ) { navigator.push(.nextSwitch(nil)) }
                    WayCard(
                        title: "Start at a socket or light",
                        text: "Pick one thing, then flip switches one at a time until it goes off.",
                        tag: "Best alone · or when you need one answer now",
                        symbol: "lightbulb"
                    ) { navigator.push(.name(nil)) }
                    Text("You can switch between the two any time. Everything you find is saved on this phone.")
                        .font(.fio(.footnote))
                        .foregroundStyle(.secondary)
                    if mapped > 0 {
                        Button("See what’s left") { navigator.push(.review) }
                            .font(.fio(.body, .medium))
                    }
                }
            }
            .padding(20)
        }
        .background(Color(.systemGroupedBackground))
        .navigationTitle("Map the switches")
        .navigationBarTitleDisplayMode(.inline)
        .flowChrome()
    }
}

private struct WayCard: View {
    let title: String
    let text: String
    let tag: String
    let symbol: String
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            VStack(alignment: .leading, spacing: 10) {
                HStack {
                    Image(systemName: symbol).foregroundStyle(Color.fioAccent)
                    Text(title).font(.fio(.title3, .semibold))
                    Spacer()
                    Image(systemName: "chevron.right").foregroundStyle(.tertiary)
                }
                Text(text).font(.fio(.body)).foregroundStyle(.secondary)
                Text(tag)
                    .font(.fio(.footnote, .medium))
                    .padding(.horizontal, 10)
                    .padding(.vertical, 6)
                    .background(Color(.tertiarySystemFill), in: Capsule())
            }
            .multilineTextAlignment(.leading)
            .padding(18)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(
                Color(.secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 18, style: .continuous))
        }
        .buttonStyle(.plain)
    }
}
