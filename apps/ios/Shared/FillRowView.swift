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
                content(panel, RowFill(panel: panel, letter: editor.letter(ofPanel: panelID)))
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
                Text("Go left to right and tap how many slots each breaker takes. A blank cover is an empty slot.")
                    .font(.fio(.callout))
                    .foregroundStyle(.secondary)

                VStack(alignment: .leading, spacing: 8) {
                    HStack(alignment: .firstTextBaseline) {
                        Text(Position.stepper(row, of: panel.rowCount)).font(.fio(.headline, .semibold))
                        Spacer()
                        if free == 0 {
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

                HStack(spacing: 10) {
                    ForEach(1...4, id: \.self) { slots in
                        WidthTile(slots: slots) { add(slots, fill) }
                            .disabled(slots > free)
                    }
                }
                .fixedSize(horizontal: false, vertical: true)

                if free > 0 {
                    SecondaryButton("Fill the rest with 1-slot breakers") {
                        let added = fill.fillRest(row: row)
                        cascade = added.map(\.id)
                        if change(.switchAdd(panelId: panelID, switches: added)) { selectedID = added.last?.id }
                    }
                    .transition(.opacity)
                }

                if let selected {
                    WidthCard(
                        sw: selected,
                        range: fill.allowedSlots(for: selected),
                        onSlots: { slots in
                            change(
                                .switchUpdate(panelId: panelID, switchId: selected.id, patch: SwitchPatch(slots: slots))
                            )
                        },
                        gaps: fill.allowedGap(for: selected),
                        onGap: { gap in
                            change(.switchUpdate(panelId: panelID, switchId: selected.id, patch: SwitchPatch(gap: gap)))
                        },
                        onRemove: {
                            cascade = []
                            if change(.switchRemove(panelId: panelID, switchIds: [selected.id])) {
                                selectedID = nil
                            }
                        }
                    )
                }
            }
            .padding(.horizontal, 16)
            .padding(.vertical, 20)
        }
        .background(Color(.systemGroupedBackground))
        .onChange(of: free == 0) { _, full in justFilled = full }
        .flowBottomBar {
            PrimaryButton(row < panel.rowCount ? "Next row" : "Continue") {
                navigator.push(row < panel.rowCount ? .fill(panelID: panelID, row: row + 1) : afterRows)
            }
        }
    }

    private func add(_ slots: Int, _ fill: RowFill) {
        let sw = fill.make(slots: slots, row: row)
        cascade = []
        if change(.switchAdd(panelId: panelID, switches: [sw])) { selectedID = sw.id }
    }

    private var afterRows: FlowStep { editor.site.roomNames.isEmpty ? .rooms : .choose }

    @discardableResult
    private func change(_ op: SiteOp) -> Bool {
        withAnimation(.fioSettle) { editor.perform(op) }
    }

}

private struct WidthTile: View {
    let slots: Int
    let action: () -> Void

    @Environment(\.isEnabled) private var isEnabled

    var body: some View {
        Button(action: action) {
            VStack(spacing: 2) {
                Text("\(slots)").font(.fio(.title2, .semibold))
                Text(slots == 1 ? "slot" : "slots").font(.fio(.footnote)).foregroundStyle(.secondary)
            }
            .lineLimit(1)
            .minimumScaleFactor(0.6)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .padding(.vertical, 12)
            .padding(.horizontal, 4)
            .background(
                Color(.secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 14, style: .continuous)
            )
            .opacity(isEnabled ? 1 : 0.45)
        }
        .buttonStyle(ShrinkOnPress())
        .accessibilityLabel("Add a breaker, \(plural(slots, "slot")) wide")
    }
}

private struct WidthCard: View {
    let sw: Switch
    let range: ClosedRange<Int>
    let onSlots: (Int) -> Void
    let gaps: ClosedRange<Int>
    let onGap: (Int) -> Void
    let onRemove: () -> Void

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text(sw.code).font(.fio(.headline, .semibold))
                    Text(plural(sw.slots, "slot"))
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
                Button("Remove \(sw.code)", systemImage: "trash", role: .destructive, action: onRemove)
                    .labelStyle(.iconOnly)
                    .buttonStyle(.borderless)
                    .frame(minWidth: 44, minHeight: 44)
            }
            if gaps.upperBound > 0 {
                Stepper(value: Binding(get: { sw.emptyBefore }, set: { onGap($0) }), in: gaps) {
                    LabeledContent("Empty slots before", value: "\(sw.emptyBefore)")
                }
            }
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
