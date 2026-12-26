import FioKit
import SwiftUI

struct SwitchPicker: View {
    let site: Site
    @Binding var selection: SwitchRef?
    var state: (Switch) -> SwitchState = { _ in .todo }
    var canPick: ((Switch) -> Bool)?
    var start: SwitchRef?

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
                RowStrip(
                    panel: panel,
                    row: row,
                    state: { tileState($0) },
                    focus: selection?.switchId,
                    onTap: { sw in
                        guard isPickable(sw) else { return }
                        selection = SwitchRef(panelId: panel.id, switchId: sw.id)
                    }
                )
                .id("\(panel.id) \(row)")
            }
        }
        .onAppear(perform: showStart)
        .onChange(of: panelID) {
            let shown = [selection, start].compactMap { $0 }.first { $0.panelId == panelID }
            row = shown.flatMap { site.sw($0)?.row } ?? 1
        }
    }

    private func tileState(_ sw: Switch) -> SwitchState {
        if selection?.switchId == sw.id { return .off }
        return isPickable(sw) ? state(sw) : .dimmed
    }

    private func isPickable(_ sw: Switch) -> Bool { canPick?(sw) ?? true }

    private func showStart() {
        if let shown = selection ?? start, let sw = site.sw(shown) {
            panelID = shown.panelId
            row = sw.row
        } else {
            panelID = site.panels.first?.id ?? ""
            row = 1
        }
    }
}
