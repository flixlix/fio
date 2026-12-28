import FioKit
import SwiftUI

struct PanelDetailsView: View {
    let site: Site
    let panel: Panel

    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    @State private var name: String
    @State private var letter: String
    @State private var rows: Int
    @State private var slots: Int
    @State private var failed = false

    init(site: Site, panel: Panel) {
        self.site = site
        self.panel = panel
        _name = State(initialValue: panel.name)
        _letter = State(initialValue: site.letter(ofPanel: panel.id))
        _rows = State(initialValue: panel.rowCount)
        _slots = State(initialValue: panel.slotsPerRow)
    }

    private var trimmed: String { name.trimmingCharacters(in: .whitespacesAndNewlines) }
    private var recoded: [SiteOp] { panel.opsToUse(letter: letter) }

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    LabeledContent("Name") {
                        TextField("Top floor, garage…", text: $name)
                            .textInputAutocapitalization(.sentences)
                            .multilineTextAlignment(.trailing)
                    }
                    if panel.letterOnCodes != nil {
                        LetterPicker(choices: site.letterChoices(forPanel: panel.id), letter: $letter)
                    }
                } footer: {
                    if !recoded.isEmpty {
                        Text(
                            "\(plural(recoded.count, "code")) will start with \(letter). Labels you printed need printing again."
                        )
                    }
                }
                Section {
                    Stepper(value: $rows, in: panel.allowedRows) {
                        LabeledContent("Rows", value: "\(rows)")
                    }
                    Stepper(value: $slots, in: panel.allowedSlotsPerRow) {
                        LabeledContent("Slots per row", value: "\(slots)")
                    }
                }
            }
            .navigationTitle("Panel settings")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Save", action: save).disabled(trimmed.isEmpty)
                }
            }
            .alert("That didn’t save. Try again.", isPresented: $failed) {
                Button("OK", role: .cancel) {}
            }
        }
        .presentationDetents([.medium, .large])
    }

    private func save() {
        let patch = PanelPatch(
            name: trimmed == panel.name ? nil : trimmed, rowCount: rows == panel.rowCount ? nil : rows,
            slotsPerRow: slots == panel.slotsPerRow ? nil : slots)
        let update: [SiteOp] = patch == PanelPatch() ? [] : [.panelUpdate(panelId: panel.id, patch: patch)]
        Task {
            if await model.perform(update + recoded) {
                dismiss()
            } else {
                failed = true
            }
        }
    }
}
