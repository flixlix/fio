import FioKit
import SwiftUI

struct CheckPanelView: View {
    let panelID: String

    @Environment(AppModel.self) private var model
    @Environment(SiteEditor.self) private var editor
    @State private var fixed: FixedSwitch?

    private struct FixedSwitch: Identifiable {
        let id: String
    }

    var body: some View {
        if let panel = editor.site.panel(id: panelID), let check = editor.check {
            List {
                Section {
                    Image(uiImage: check.photo)
                        .resizable()
                        .scaledToFit()
                        .clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
                        .frame(maxWidth: .infinity, maxHeight: 280)
                        .listRowInsets(EdgeInsets())
                        .listRowBackground(Color.clear)
                        .accessibilityLabel("Your photo")
                } footer: {
                    Text("Tap anything that’s wrong. You can also fix the labels later.").font(.fio(.callout))
                }
                ForEach(1...max(1, panel.rowCount), id: \.self) { row in
                    Section(Position.row(row, of: panel.rowCount).map(Position.capitalized) ?? "Switches") {
                        rows(panel.switches.filter { $0.row == row }, row: row, check)
                    }
                }
            }
            .listStyle(.insetGrouped)
            .navigationTitle("Is this your panel?")
            .flowChrome()
            .flowBottomBar { PrimaryButton("Save", action: save) }
            .sheet(item: $fixed) { FixSwitchSheet(panelID: panelID, switchID: $0.id) }
        } else {
            ContentUnavailableView("Nothing left to check", systemImage: "checkmark")
        }
    }

    @ViewBuilder
    private func rows(_ switches: [Switch], row: Int, _ check: PhotoCheck) -> some View {
        if switches.isEmpty {
            Button("Add a switch") {
                if let new = editor.addRead(nextTo: nil, before: false, row: row, inPanel: panelID) {
                    fixed = FixedSwitch(id: new)
                }
            }
        }
        ForEach(switches) { sw in
            Button {
                fixed = FixedSwitch(id: sw.id)
            } label: {
                HStack(spacing: 12) {
                    Text([sw.label, sw.type.name].first { !$0.isEmpty } ?? "No label")
                        .foregroundStyle(sw.label.isEmpty && sw.type.name.isEmpty ? .secondary : .primary)
                    Spacer(minLength: 8)
                    if !check.doubts(on: sw).isEmpty {
                        Text("Is this right?").font(.fio(.subheadline, .semibold)).foregroundStyle(Color.fioAccent)
                    }
                }
                .contentShape(Rectangle())
            }
            .tint(.primary)
        }
    }

    private func save() {
        editor.keepCheck()
        model.tab = .panel
        model.flow = nil
    }
}
