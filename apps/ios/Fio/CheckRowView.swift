import FioKit
import SwiftUI

struct CheckRowView: View {
    let panelID: String
    let row: Int

    @Environment(SiteEditor.self) private var editor
    @Environment(FlowNavigator.self) private var navigator
    @State private var selectedID: String?

    var body: some View {
        if let panel = editor.site.panel(id: panelID), let check = editor.check {
            content(panel, check)
        } else {
            ContentUnavailableView("Nothing left to check", systemImage: "checkmark")
        }
    }

    private func content(_ panel: Panel, _ check: PhotoCheck) -> some View {
        let fill = RowFill(panel: panel, letter: editor.letter(ofPanel: panelID))
        let switches = fill.switches(inRow: row)
        let unsure = switches.first { !check.doubts(on: $0).isEmpty }
        let selected = switches.first { $0.id == selectedID } ?? unsure ?? switches.first
        return ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                if row == 1 {
                    Text("Does this match your panel? Tap a switch to change it.")
                        .font(.fio(.callout))
                        .foregroundStyle(.secondary)
                }
                if check.rows.indices.contains(row - 1) {
                    RowPhoto(
                        photo: check.photo, row: check.rows[row - 1],
                        selected: selected.flatMap { check.switches[$0.id] })
                }
                VStack(alignment: .leading, spacing: 8) {
                    Text(Position.stepper(row, of: panel.rowCount)).font(.fio(.headline, .semibold))
                    RowStrip(
                        panel: panel,
                        row: row,
                        state: { sw in
                            if sw.id == selected?.id { return .off }
                            return check.doubts(on: sw).isEmpty ? .todo : .unsure
                        },
                        focus: selected?.id,
                        onTap: { selectedID = $0.id }
                    )
                }
                if let selected {
                    ReadSwitchCard(
                        sw: selected, doubts: check.doubts(on: selected), fill: fill,
                        onChange: { patch in change(selected, patch, in: panel) },
                        onAdd: { before in add(nextTo: selected, before: before, fill) },
                        onRemove: { remove(selected, in: panel) }
                    )
                    .id(selected.id)
                } else {
                    SecondaryButton("Add a breaker") { add(nextTo: nil, before: false, fill) }
                }
            }
            .padding(.horizontal, 16)
            .padding(.vertical, 20)
        }
        .scrollDismissesKeyboard(.interactively)
        .background(Color(.systemGroupedBackground))
        .navigationTitle("Check row \(row)")
        .flowChrome()
        .flowBottomBar { button(selected, check, among: switches, in: panel) }
    }

    @ViewBuilder
    private func button(
        _ selected: Switch?, _ check: PhotoCheck, among switches: [Switch], in panel: Panel
    ) -> some View {
        if let selected, !check.doubts(on: selected).isEmpty {
            PrimaryButton("\(selected.code) is right") {
                editor.settle(selected)
                selectedID = switches.first { $0.id != selected.id && !check.doubts(on: $0).isEmpty }?.id ?? selected.id
            }
        } else if let next = switches.first(where: { !check.doubts(on: $0).isEmpty }) {
            PrimaryButton("Check \(next.code)") { selectedID = next.id }
        } else if row < panel.rowCount {
            PrimaryButton("Next row") { navigator.push(.checkRow(panelID: panelID, row: row + 1)) }
        } else {
            PrimaryButton("Save the panel") {
                editor.keepCheck()
                navigator.leavePhoto(to: editor.stepAfterRows)
            }
        }
    }

    private func change(_ sw: Switch, _ patch: SwitchPatch, in panel: Panel) {
        selectedID = sw.id
        editor.perform(.switchUpdate(panelId: panel.id, switchId: sw.id, patch: patch))
        editor.settle(sw, patch.label == nil ? [.width] : [.label])
    }

    private func add(nextTo sw: Switch?, before: Bool, _ fill: RowFill) {
        let new = fill.make(row: row)
        let ops = fill.panel.opsToAdd(new, nextTo: sw, before: before)
        if withAnimation(.fioSettle, { editor.correct(ops, inPanel: panelID) }) { selectedID = new.id }
    }

    private func remove(_ sw: Switch, in panel: Panel) {
        _ = withAnimation(.fioSettle) { editor.correct(panel.opsToTakeOut(sw), inPanel: panelID) }
        selectedID = nil
    }
}
