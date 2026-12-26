import FioKit
import SwiftUI

struct FixSwitchSheet: View {
    let panelID: String

    @Environment(SiteEditor.self) private var editor
    @Environment(\.dismiss) private var dismiss
    @State private var switchID: String
    @FocusState private var isTyping: Bool

    init(panelID: String, switchID: String) {
        self.panelID = panelID
        _switchID = State(initialValue: switchID)
    }

    var body: some View {
        NavigationStack {
            if let panel = editor.site.panel(id: panelID), let sw = panel.switches.first(where: { $0.id == switchID }) {
                form(sw, panel)
            }
        }
        .presentationDetents([.large])
    }

    private func form(_ sw: Switch, _ panel: Panel) -> some View {
        let fill = RowFill(panel: panel, letter: editor.letter(ofPanel: panelID))
        return Form {
            if let check = editor.check, let read = check.switches[sw.id], check.rows.indices.contains(sw.row - 1) {
                RowPhoto(photo: check.photo, row: check.rows[sw.row - 1], selected: read)
                    .listRowInsets(EdgeInsets())
                    .listRowBackground(Color.clear)
            }
            Section("Label on the panel") {
                TextField("None", text: Binding(get: { sw.label }, set: { rename(sw, $0) }), axis: .vertical)
                    .textInputAutocapitalization(.sentences)
                    .autocorrectionDisabled()
                    .submitLabel(.done)
                    .focused($isTyping)
            }
            Section {
                Stepper(
                    value: Binding(get: { sw.slots }, set: { change(sw, SwitchPatch(slots: $0)) }),
                    in: fill.allowedSlots(for: sw)
                ) {
                    LabeledContent("Slots wide", value: "\(sw.slots)")
                }
                Stepper(
                    value: Binding(get: { sw.emptyBefore }, set: { change(sw, SwitchPatch(gap: $0)) }),
                    in: fill.allowedGap(for: sw)
                ) {
                    LabeledContent("Empty slots before", value: "\(sw.emptyBefore)")
                }
            }
            Section {
                if fill.freeSlots(inRow: sw.row) > 0
                    || fill.switches(inRow: sw.row).contains(where: { $0.emptyBefore > 0 })
                {
                    Button("Add a switch before it") { add(nextTo: sw, before: true) }
                    Button("Add a switch after it") { add(nextTo: sw, before: false) }
                }
                Button("Not a switch", role: .destructive) { remove(sw, panel) }
            }
        }
        .navigationTitle(Position.capitalized(Position.words(sw, in: panel)))
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .confirmationAction) {
                Button("Done") {
                    editor.settle(sw)
                    dismiss()
                }
            }
        }
    }

    private func rename(_ sw: Switch, _ text: String) {
        if text.contains(where: \.isNewline) { isTyping = false }
        let label = text.split(whereSeparator: \.isNewline).joined(separator: " ")
        if label != sw.label { change(sw, SwitchPatch(label: label)) }
    }

    private func change(_ sw: Switch, _ patch: SwitchPatch) {
        editor.perform(.switchUpdate(panelId: panelID, switchId: sw.id, patch: patch))
    }

    private func add(nextTo sw: Switch, before: Bool) {
        editor.settle(sw)
        if let new = editor.addRead(nextTo: sw, before: before, row: sw.row, inPanel: panelID) { switchID = new }
    }

    private func remove(_ sw: Switch, _ panel: Panel) {
        dismiss()
        editor.correct(panel.opsToTakeOut(sw), inPanel: panelID)
    }
}
