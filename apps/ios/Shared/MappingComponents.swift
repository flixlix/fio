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
    var compact = false

    var body: some View {
        VStack(spacing: compact ? 3 : 5) {
            Text(module.code)
                .font(.fio(.caption2, .semibold, mono: true))
                .foregroundStyle(state == .off ? Color.fioOffInk : Color.primary)
                .lineLimit(1)
                .minimumScaleFactor(0.7)
            HStack(spacing: 4) {
                Lever(isDown: state == .off, isMain: module.type == .main, compact: compact)
                if module.type == .rcd, !compact {
                    Text("T")
                        .font(.system(size: 7, weight: .bold))
                        .foregroundStyle(Color.fioModuleFace)
                        .frame(width: 11, height: 11)
                        .background(Color.fioLeverSlot, in: Circle())
                        .accessibilityHidden(true)
                }
            }
        }
        .padding(.horizontal, 2)
        .padding(.vertical, compact ? 4 : 6)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background {
            RoundedRectangle(cornerRadius: 6, style: .continuous)
                .fill(face)
                .shadow(color: .black.opacity(state == .off ? 0.18 : 0.1), radius: state == .off ? 3 : 1, y: 1)
        }
        .overlay {
            RoundedRectangle(cornerRadius: 6, style: .continuous)
                .strokeBorder(state == .off ? Color.fioOff : Color.primary.opacity(0.08), lineWidth: state == .off ? 2 : 0.5)
        }
        .overlay(alignment: .topTrailing) {
            if state == .mapped {
                Circle()
                    .fill(Color.fioAccent)
                    .frame(width: 5, height: 5)
                    .padding(4)
            }
        }
        .opacity(state == .dimmed ? 0.35 : 1)
        .animation(.spring(response: 0.3, dampingFraction: 0.85), value: state)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(accessibilityText)
    }

    private var face: AnyShapeStyle {
        if state == .off { return AnyShapeStyle(Color.fioOff.opacity(0.22).gradient) }
        return AnyShapeStyle(Color.fioModuleFace.gradient)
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

private struct Lever: View {
    let isDown: Bool
    let isMain: Bool
    let compact: Bool

    var body: some View {
        let width: CGFloat = compact ? 9 : 11
        let height: CGFloat = compact ? 16 : 22
        RoundedRectangle(cornerRadius: 3, style: .continuous)
            .fill(Color.fioLeverSlot)
            .frame(width: width + 4, height: height)
            .overlay(alignment: isDown ? .bottom : .top) {
                RoundedRectangle(cornerRadius: 2, style: .continuous)
                    .fill(knob.gradient)
                    .overlay(alignment: isDown ? .bottom : .top) {
                        Rectangle().fill(Color.black.opacity(0.12)).frame(height: 1).padding(.horizontal, 2).padding(.vertical, 2)
                    }
                    .frame(width: width, height: height * 0.55)
                    .shadow(color: .black.opacity(0.35), radius: 0.5, y: isDown ? -0.5 : 0.5)
                    .padding(2)
            }
    }

    private var knob: Color {
        if isDown { return .fioOff }
        return isMain ? .fioMain : .fioLever
    }
}

private struct FreeSlots: View {
    let units: Int

    var body: some View {
        RoundedRectangle(cornerRadius: 6, style: .continuous)
            .fill(Color.fioModuleFace.opacity(0.35))
            .overlay {
                RoundedRectangle(cornerRadius: 6, style: .continuous)
                    .strokeBorder(style: StrokeStyle(lineWidth: 1, dash: [3, 3]))
                    .foregroundStyle(Color.primary.opacity(0.18))
            }
            .overlay {
                Text(units == 1 ? "free" : "\(units) free")
                    .font(.fio(.caption2, .medium))
                    .foregroundStyle(.tertiary)
                    .lineLimit(1)
                    .minimumScaleFactor(0.6)
                    .padding(.horizontal, 6)
            }
            .accessibilityLabel(plural(units, "free slot"))
    }
}

struct PressableStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(configuration.isPressed ? 0.96 : 1)
            .brightness(configuration.isPressed ? -0.03 : 0)
            .animation(.spring(response: 0.25, dampingFraction: 1), value: configuration.isPressed)
    }
}

struct RowStrip: View {
    let panel: Panel
    let row: Int
    var state: (Module) -> SwitchState = { _ in .todo }
    var focus: String?
    var onTap: ((Module) -> Void)?
    var onSwipe: ((Int) -> Void)?
    var showsFreeSlots = true
    var height: CGFloat = 58

    @State private var width: CGFloat = 0
    @State private var movingDown = true
    @State private var taps = 0
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    private let spacing: CGFloat = 3
    private let minimumSlot: CGFloat = 22

    private var modules: [Module] { panel.modules.filter { $0.row == row } }
    private var used: Int { modules.reduce(0) { $0 + max(1, $1.units) } }
    private var columns: Int { max(panel.unitsPerRow, used, 1) }
    private var free: Int { max(0, panel.unitsPerRow - used) }

    private var contentWidth: CGFloat {
        let needed = CGFloat(columns) * minimumSlot + spacing * CGFloat(columns - 1)
        return max(width, needed)
    }

    var body: some View {
        ScrollViewReader { proxy in
            ScrollView(.horizontal, showsIndicators: contentWidth > width + 1) {
                DINRailLayout(columns: columns, spacing: spacing) {
                    ForEach(modules) { module in
                        tile(module)
                            .frame(height: height)
                            .id(module.id)
                            .layoutValue(key: ModuleUnits.self, value: max(1, module.units))
                    }
                    if showsFreeSlots, free > 0 {
                        FreeSlots(units: free)
                            .frame(height: height)
                            .layoutValue(key: ModuleUnits.self, value: free)
                    }
                }
                .frame(width: contentWidth, height: height)
                .id(row)
                .transition(rowTransition)
            }
            .clipped()
            .scrollDisabled(contentWidth <= width + 1)
            .onAppear { reveal(proxy) }
            .onChange(of: focus) { reveal(proxy) }
            .onChange(of: row) { old, new in
                movingDown = new > old
                reveal(proxy)
            }
        }
        .frame(height: height)
        .onGeometryChange(for: CGFloat.self) { $0.size.width } action: { width = $0 }
        .padding(.horizontal, 10)
        .padding(.vertical, 12)
        .background {
            ZStack {
                RoundedRectangle(cornerRadius: 16, style: .continuous)
                    .fill(Color.fioEnclosure)
                Rectangle()
                    .fill(Color.fioRail)
                    .frame(height: 10)
                    .overlay {
                        VStack {
                            Rectangle().fill(Color.white.opacity(0.25)).frame(height: 0.5)
                            Spacer()
                            Rectangle().fill(Color.black.opacity(0.12)).frame(height: 0.5)
                        }
                    }
            }
        }
        .overlay {
            RoundedRectangle(cornerRadius: 16, style: .continuous)
                .strokeBorder(Color.primary.opacity(0.06), lineWidth: 1)
        }
        .simultaneousGesture(
            DragGesture(minimumDistance: 24).onEnded { value in
                guard let onSwipe else { return }
                let dy = value.predictedEndTranslation.height
                guard abs(dy) > 40, abs(dy) > abs(value.predictedEndTranslation.width) * 1.5 else { return }
                onSwipe(dy < 0 ? 1 : -1)
            }
        )
        .sensoryFeedback(.selection, trigger: row)
        .sensoryFeedback(.impact(weight: .light), trigger: taps)
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Row \(row)")
    }

    @ViewBuilder
    private func tile(_ module: Module) -> some View {
        let tile = SwitchTile(module: module, state: state(module), compact: height < 50)
        if let onTap {
            Button {
                taps += 1
                onTap(module)
            } label: { tile }
                .buttonStyle(PressableStyle())
        } else {
            tile
        }
    }

    private var rowTransition: AnyTransition {
        if reduceMotion { return .opacity }
        return .asymmetric(
            insertion: .move(edge: movingDown ? .bottom : .top).combined(with: .opacity),
            removal: .move(edge: movingDown ? .top : .bottom).combined(with: .opacity)
        )
    }

    private func reveal(_ proxy: ScrollViewProxy) {
        guard let focus, contentWidth > width + 1 else { return }
        withAnimation(.snappy) { proxy.scrollTo(focus, anchor: .trailing) }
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
                Text("Tap the switch, or swipe for other rows.")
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
                    },
                    onSwipe: { delta in
                        withAnimation(.snappy) { row = min(max(1, row + delta), max(1, panel.rowCount)) }
                    },
                    showsFreeSlots: false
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
        .background(Color(.secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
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
            Button { pick(name) } label: {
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
            Button { pick(query) } label: {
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
            .searchable(text: $query, placement: .navigationBarDrawer(displayMode: .always), prompt: "Search or add a room")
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
    var ink: Color = .white
    let action: () -> Void

    init(_ title: String, tint: Color = .fioAccent, ink: Color = .white, action: @escaping () -> Void) {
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
        .buttonStyle(FilledButtonStyle(fill: isEnabled ? tint : Color(.systemGray5), ink: isEnabled ? ink : Color(.secondaryLabel)))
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
