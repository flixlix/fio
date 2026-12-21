import FioKit
import SwiftUI

enum SwitchState {
    case todo
    case mapped
    case off
    case dimmed
}

struct SwitchTile: View {
    let module: Module
    let state: SwitchState

    var body: some View {
        Text(module.code)
            .font(.fio(.footnote, .semibold, mono: true))
            .monospacedDigit()
            .lineLimit(1)
            .minimumScaleFactor(0.5)
            .padding(.horizontal, state == .off ? 6 : 2)
            .foregroundStyle(ink)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .overlay {
                if state == .off {
                    RoundedRectangle(cornerRadius: 8, style: .continuous)
                        .strokeBorder(Color.fioAccent, lineWidth: 2)
                        .padding(2)
                }
            }
            .background(state == .dimmed ? Color(.tertiarySystemFill) : .clear)
            .contentShape(Rectangle())
            .animation(.easeOut(duration: 0.2), value: state)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(accessibilityText)
    }

    private var ink: Color {
        switch state {
        case .off: .fioAccent
        case .todo, .mapped: .secondary
        case .dimmed: Color(.tertiaryLabel)
        }
    }

    private var accessibilityText: String {
        let kind = module.type == .breaker ? "" : ", \(module.type.title)"
        switch state {
        case .off: return "\(module.code)\(kind), selected"
        case .mapped: return "\(module.code)\(kind), mapped"
        case .todo, .dimmed: return "\(module.code)\(kind)"
        }
    }
}

private struct FreeSlots: View {
    let units: Int

    var body: some View {
        Text(units == 1 ? "free" : "\(units) free")
            .font(.fio(.caption))
            .foregroundStyle(.tertiary)
            .lineLimit(1)
            .minimumScaleFactor(0.6)
            .padding(.horizontal, 4)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .accessibilityLabel(plural(units, "free slot"))
    }
}

struct PressableStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .background(Color.primary.opacity(configuration.isPressed ? 0.08 : 0))
    }
}

struct RowStrip: View {
    let panel: Panel
    let row: Int
    var state: (Module) -> SwitchState = { _ in .todo }
    var focus: String?
    var onTap: ((Module) -> Void)?
    var showsFreeSlots = true
    var height: CGFloat = 52

    @State private var width: CGFloat = 0
    @State private var taps = 0
    private let minimumSlot: CGFloat = 24
    private let shape = RoundedRectangle(cornerRadius: 12, style: .continuous)

    private var modules: [Module] { panel.modules.filter { $0.row == row } }
    private var used: Int { modules.reduce(0) { $0 + max(1, $1.units) } }
    private var free: Int { max(0, panel.unitsPerRow - used) }
    private var showsFree: Bool { showsFreeSlots && free > 0 }
    private var columns: Int { max(1, used + (showsFree ? free : 0)) }

    private var contentWidth: CGFloat {
        max(width, CGFloat(columns) * minimumSlot)
    }

    var body: some View {
        ScrollViewReader { proxy in
            ScrollView(.horizontal, showsIndicators: false) {
                DINRailLayout(columns: columns, spacing: 0) {
                    ForEach(modules) { module in
                        tile(module)
                            .frame(height: height)
                            .overlay(alignment: .trailing) {
                                if module.id != modules.last?.id || showsFree {
                                    Rectangle().fill(Color(.separator)).frame(width: 0.5)
                                }
                            }
                            .id(module.id)
                            .layoutValue(key: ModuleUnits.self, value: max(1, module.units))
                    }
                    if showsFree {
                        FreeSlots(units: free)
                            .frame(height: height)
                            .layoutValue(key: ModuleUnits.self, value: free)
                    }
                }
                .frame(width: contentWidth, height: height)
            }
            .scrollDisabled(contentWidth <= width + 1)
            .onAppear { reveal(proxy) }
            .onChange(of: focus) { reveal(proxy) }
            .onChange(of: row) { reveal(proxy) }
        }
        .frame(height: height)
        .onGeometryChange(for: CGFloat.self) {
            $0.size.width
        } action: {
            width = $0
        }
        .background(Color.fioCell)
        .clipShape(shape)
        .overlay { shape.strokeBorder(Color(.separator), lineWidth: 0.5) }
        .sensoryFeedback(.selection, trigger: taps)
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Row \(row)")
    }

    @ViewBuilder
    private func tile(_ module: Module) -> some View {
        let tile = SwitchTile(module: module, state: state(module))
        if let onTap {
            Button {
                taps += 1
                onTap(module)
            } label: {
                tile
            }
            .buttonStyle(PressableStyle())
        } else {
            tile
        }
    }

    private func reveal(_ proxy: ScrollViewProxy) {
        guard let focus, contentWidth > width + 1 else { return }
        withAnimation(.snappy) { proxy.scrollTo(focus, anchor: .center) }
    }
}

struct RowStepper: View {
    @Binding var row: Int
    let count: Int

    var body: some View {
        HStack {
            Button {
                withAnimation(.snappy) { row = max(1, row - 1) }
            } label: {
                Image(systemName: "chevron.up").frame(width: 28, height: 28)
            }
            .buttonStyle(.bordered)
            .buttonBorderShape(.circle)
            .disabled(row <= 1)
            .accessibilityLabel("Row above")

            Spacer()
            VStack(spacing: 2) {
                Text(Position.stepper(row, of: count)).font(.fio(.headline, .semibold))
                Text("counting from the top").font(.fio(.footnote)).foregroundStyle(.secondary)
            }
            .accessibilityElement(children: .combine)
            Spacer()

            Button {
                withAnimation(.snappy) { row = min(count, row + 1) }
            } label: {
                Image(systemName: "chevron.down").frame(width: 28, height: 28)
            }
            .buttonStyle(.bordered)
            .buttonBorderShape(.circle)
            .disabled(row >= count)
            .accessibilityLabel("Row below")
        }
    }
}

struct SwitchPicker: View {
    let site: Site
    @Binding var selection: ModuleRef?
    var state: (Module) -> SwitchState = { _ in .todo }
    var canPick: (Module) -> Bool = { $0.type.isMappable }

    @State private var panelID = ""
    @State private var row = 1

    private var panel: Panel? { site.panel(id: panelID) ?? site.panels.first }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            if site.panels.count > 1 {
                Picker("Panel", selection: $panelID) {
                    ForEach(site.panels) { Text($0.name).tag($0.id) }
                }
                .pickerStyle(.segmented)
            }
            if let panel {
                RowStepper(row: $row, count: max(1, panel.rowCount))
                Text("Tap the switch.")
                    .font(.fio(.footnote))
                    .foregroundStyle(.secondary)
                RowStrip(
                    panel: panel,
                    row: row,
                    state: { tileState($0) },
                    focus: selection?.moduleId,
                    onTap: { module in
                        guard canPick(module) else { return }
                        selection = ModuleRef(panelId: panel.id, moduleId: module.id)
                    }
                )
            }
        }
        .onAppear(perform: start)
        .onChange(of: panelID) {
            if let selection, selection.panelId == panelID, let module = site.module(selection) {
                row = module.row
            } else {
                row = 1
            }
        }
    }

    private func tileState(_ module: Module) -> SwitchState {
        if selection?.moduleId == module.id { return .off }
        return canPick(module) ? state(module) : .dimmed
    }

    private func start() {
        if let selection, let module = site.module(selection) {
            panelID = selection.panelId
            row = module.row
        } else {
            panelID = site.panels.first?.id ?? ""
            row = 1
        }
    }
}

struct StepCard: View {
    let steps: [String]

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            ForEach(Array(steps.enumerated()), id: \.offset) { offset, step in
                HStack(spacing: 12) {
                    Text("\(offset + 1)")
                        .font(.fio(.subheadline, .semibold))
                        .foregroundStyle(Color(.systemBackground))
                        .frame(width: 28, height: 28)
                        .background(Color.primary, in: Circle())
                    Text(step).font(.fio(.body))
                }
            }
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(
            Color(.secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
    }
}

struct SearchOrAddField: View {
    let prompt: String
    let suggestions: [String]
    let addLabel: (String) -> String
    let onPick: (String) -> Void

    @State private var text = ""
    @FocusState private var focused: Bool

    private var query: String { text.trimmingCharacters(in: .whitespacesAndNewlines) }
    private var matches: [String] { query.isEmpty ? [] : Suggest.matches(query, in: suggestions) }

    var body: some View {
        TextField(prompt, text: $text)
            .focused($focused)
            .submitLabel(.done)
            .onSubmit(submit)
        ForEach(matches, id: \.self) { name in
            Button {
                pick(name)
            } label: {
                HStack {
                    Text(name)
                    Spacer()
                    if name == matches.first {
                        Text("Return").font(.fio(.footnote)).foregroundStyle(.secondary)
                    }
                }
            }
            .tint(.primary)
        }
        if !query.isEmpty, !Suggest.isExact(query, in: matches) {
            Button {
                pick(query)
            } label: {
                Label(addLabel(query), systemImage: "plus")
            }
        }
    }

    private func submit() {
        guard !query.isEmpty else { return }
        pick(matches.first ?? query)
    }

    private func pick(_ name: String) {
        onPick(name)
        text = ""
        focused = true
    }
}

struct RoomPicker: View {
    let site: Site
    let current: String?
    let onPick: (String?) -> Void
    let onAdd: (String) -> Void

    @Environment(\.dismiss) private var dismiss
    @State private var query = ""

    private var trimmed: String { query.trimmingCharacters(in: .whitespacesAndNewlines) }

    var body: some View {
        NavigationStack {
            List {
                if trimmed.isEmpty {
                    Section {
                        row("No room", selected: current == nil) { onPick(nil) }
                    }
                }
                ForEach(site.floors) { floor in
                    let rooms = floor.rooms.filter(matches)
                    if !rooms.isEmpty {
                        Section(site.floors.count > 1 ? floor.name : "Rooms") {
                            ForEach(rooms) { room in
                                row(room.name, selected: room.id == current) { onPick(room.id) }
                            }
                        }
                    }
                }
                if !trimmed.isEmpty, !Suggest.isExact(trimmed, in: site.roomNames) {
                    Section {
                        Button {
                            onAdd(trimmed)
                            dismiss()
                        } label: {
                            Label("Add “\(trimmed)” as a room", systemImage: "plus")
                        }
                    }
                }
            }
            .searchable(
                text: $query, placement: .navigationBarDrawer(displayMode: .always), prompt: "Search or add a room"
            )
            .onSubmit(of: .search, submit)
            .navigationTitle("Room")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
            }
        }
    }

    private func matches(_ room: Room) -> Bool {
        trimmed.isEmpty || FioText.normalize(room.name).contains(FioText.normalize(trimmed))
    }

    private func row(_ title: String, selected: Bool, action: @escaping () -> Void) -> some View {
        Button {
            action()
            dismiss()
        } label: {
            HStack {
                Text(title)
                Spacer()
                if selected {
                    Image(systemName: "checkmark").foregroundStyle(Color.fioAccent)
                }
            }
        }
        .tint(.primary)
    }

    private func submit() {
        guard !trimmed.isEmpty else { return }
        if let room = site.floors.flatMap(\.rooms).first(where: matches) {
            onPick(room.id)
            dismiss()
        } else {
            onAdd(trimmed)
            dismiss()
        }
    }
}

struct KindPicker: View {
    @Binding var kind: PointKind?

    var body: some View {
        Picker("It's a", selection: $kind) {
            ForEach(PointKind.choices, id: \.self) { kind in
                Text(kind.title).tag(Optional(kind))
            }
        }
        .pickerStyle(.segmented)
    }
}

struct ProgressHeader: View {
    let title: String
    let detail: String
    let value: Double

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text(title).font(.fio(.subheadline, .semibold))
                Spacer()
                Text(detail).font(.fio(.subheadline)).foregroundStyle(.secondary).monospacedDigit()
            }
            ProgressView(value: min(1, max(0, value)))
                .tint(.primary)
        }
        .accessibilityElement(children: .combine)
    }
}

extension View {
    func flowBottomBar<Bar: View>(@ViewBuilder _ bar: () -> Bar) -> some View {
        safeAreaInset(edge: .bottom) {
            VStack(spacing: 8) { bar() }
                .padding(.horizontal, 20)
                .padding(.top, 12)
                .padding(.bottom, 8)
                .background(.bar)
        }
    }
}

struct PrimaryButton: View {
    let title: String
    var tint: Color = .fioAccent
    var ink: Color = .fioAccentInk
    let action: () -> Void

    init(_ title: String, tint: Color = .fioAccent, ink: Color = .fioAccentInk, action: @escaping () -> Void) {
        self.title = title
        self.tint = tint
        self.ink = ink
        self.action = action
    }

    @Environment(\.isEnabled) private var isEnabled

    var body: some View {
        Button(action: action) {
            Text(title).font(.fio(.body, .semibold))
        }
        .buttonStyle(
            FilledButtonStyle(
                fill: isEnabled ? tint : Color(.systemGray5), ink: isEnabled ? ink : Color(.secondaryLabel)))
    }
}

private struct FilledButtonStyle: ButtonStyle {
    let fill: Color
    let ink: Color

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .foregroundStyle(ink)
            .multilineTextAlignment(.center)
            .padding(.horizontal, 16)
            .frame(maxWidth: .infinity, minHeight: 52)
            .background(fill, in: Capsule())
            .opacity(configuration.isPressed ? 0.8 : 1)
            .contentShape(Capsule())
    }
}

struct SecondaryButton: View {
    let title: String
    let action: () -> Void

    init(_ title: String, action: @escaping () -> Void) {
        self.title = title
        self.action = action
    }

    var body: some View {
        Button(action: action) {
            Text(title).font(.fio(.body, .medium))
        }
        .buttonStyle(FilledButtonStyle(fill: Color(.tertiarySystemFill), ink: .fioAccent))
    }
}
