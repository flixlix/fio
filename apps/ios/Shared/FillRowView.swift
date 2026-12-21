import FioKit
import SwiftUI

struct FillRowView: View {
    let panelID: String
    let row: Int

    @Environment(SiteEditor.self) private var editor
    @Environment(FlowNavigator.self) private var navigator
    @State private var selectedID: String?
    @State private var cascade: [String] = []
    @State private var justFilled = false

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
        let switches = fill.switches(inRow: row)
        let selected = switches.first { $0.id == selectedID } ?? switches.last
        let free = fill.freeSlots(inRow: row)
        return ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                Text("Left to right. Each tap adds the next switch, numbered for you, with its usual width.")
                    .font(.fio(.callout))
                    .foregroundStyle(.secondary)

                VStack(alignment: .leading, spacing: 8) {
                    HStack(alignment: .firstTextBaseline) {
                        Text(Position.stepper(row, of: panel.rowCount)).font(.fio(.headline, .semibold))
                        Spacer()
                        if free > 0 {
                            Text(
                                "\(fill.usedSlots(inRow: row)) of \(panel.slotsPerRow) slots · next is \(fill.nextCode)"
                            )
                            .font(.fio(.footnote))
                            .foregroundStyle(.secondary)
                            .monospacedDigit()
                            .contentTransition(.numericText())
                            .transition(.opacity)
                        } else {
                            DoneNote(text: "Row \(row) is full", celebrates: justFilled)
                                .font(.fio(.footnote, .medium))
                                .foregroundStyle(.secondary)
                                .transition(.opacity)
                        }
                    }
                    RowStrip(
                        panel: panel,
                        row: row,
                        state: { $0.id == selected?.id ? .off : .todo },
                        focus: selected?.id,
                        onTap: { selectedID = $0.id },
                        cascade: cascade
                    )
                }

                if let selected {
                    WidthCard(
                        sw: selected,
                        range: fill.allowedSlots(for: selected),
                        rowIsFull: free == 0,
                        onSlots: { slots in
                            change(
                                .switchUpdate(panelId: panelID, switchId: selected.id, patch: SwitchPatch(slots: slots))
                            )
                        },
                        onRemove: {
                            cascade = []
                            if change(.switchRemove(panelId: panelID, switchIds: [selected.id])) {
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
                        cascade = added.map(\.id)
                        if change(.switchAdd(panelId: panelID, switches: added)) { selectedID = added.last?.id }
                    }
                    .transition(.opacity)
                }
            }
            .padding(20)
        }
        .background(Color(.systemGroupedBackground))
        .onChange(of: free == 0) { _, full in justFilled = full }
        .flowBottomBar {
            PrimaryButton(row < panel.rowCount ? "Next row" : "Next: rooms") {
                navigator.push(row < panel.rowCount ? .fill(panelID: panelID, row: row + 1) : .rooms)
            }
        }
    }

    private func palette(_ panel: Panel) -> [SwitchType] {
        let hasMain = panel.switches.contains { $0.type == .main }
        return hasMain ? [.breaker, .rcd, .other] : [.breaker, .rcd, .main, .other]
    }

    private func add(_ type: SwitchType, _ fill: RowFill) {
        let sw = fill.make(type, row: row)
        cascade = []
        if change(.switchAdd(panelId: panelID, switches: [sw])) { selectedID = sw.id }
    }

    @discardableResult
    private func change(_ op: SiteOp) -> Bool {
        withAnimation(.fioSettle) { editor.perform(op) }
    }

    private func fillTitle(_ fill: RowFill) -> String {
        let codes = Codes.nextCodes(
            fill.panel.switches.map(\.code), prefix: fill.letter, count: fill.freeSlots(inRow: row))
        guard let first = codes.first, let last = codes.last else { return "Fill the rest with breakers" }
        return first == last
            ? "Fill the rest with a breaker (\(first))" : "Fill the rest with breakers (\(first)–\(last))"
    }
}

private struct PaletteTile: View {
    let type: SwitchType
    let action: () -> Void

    @Environment(\.isEnabled) private var isEnabled

    var body: some View {
        Button(action: action) {
            VStack(alignment: .leading, spacing: 8) {
                RoundedRectangle(cornerRadius: 4, style: .continuous)
                    .strokeBorder(Color.primary, lineWidth: 1.5)
                    .frame(width: CGFloat(Codes.defaultSlots(type)) * 12 + 4, height: 22)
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
        .buttonStyle(ShrinkOnPress())
        .accessibilityLabel("Add \(type.title)")
    }

    private var detail: String {
        switch type {
        case .other: "Timer, surge…"
        default: plural(Codes.defaultSlots(type), "slot")
        }
    }
}

private struct WidthCard: View {
    let sw: Switch
    let range: ClosedRange<Int>
    let rowIsFull: Bool
    let onSlots: (Int) -> Void
    let onRemove: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text("\(sw.code) · \(sw.type.title)").font(.fio(.headline, .semibold))
                    Text(sw.slots == 1 ? "One slot wide" : "As wide as \(sw.slots) breakers")
                        .font(.fio(.footnote))
                        .foregroundStyle(.secondary)
                }
                Spacer()
                Stepper(
                    "Width",
                    value: Binding(get: { sw.slots }, set: { onSlots($0) }),
                    in: range
                )
                .labelsHidden()
            }
            if rowIsFull, sw.slots == range.upperBound {
                Text("The row is full, so \(sw.code) can’t get wider. Remove a switch to make room.")
                    .font(.fio(.footnote))
                    .foregroundStyle(.secondary)
            }
            Button(role: .destructive, action: onRemove) {
                Label("Remove \(sw.code)", systemImage: "trash")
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
