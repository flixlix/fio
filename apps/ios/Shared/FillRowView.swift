import FioKit
import SwiftUI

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
