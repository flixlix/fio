import FioKit
import SwiftUI

struct LabelSection: View {
    let sw: Switch

    @Environment(AppModel.self) private var model
    @State private var isEditing = false
    @State private var text = ""
    @State private var failed = false

    var body: some View {
        if !model.usesSingleStack || !sw.label.isEmpty {
            VStack(alignment: .leading, spacing: 14) {
                HStack {
                    Text("Label").font(.fio(.headline, .semibold))
                    Spacer()
                    if !model.usesSingleStack {
                        Button(sw.label.isEmpty ? "Add" : "Edit") {
                            text = sw.label
                            isEditing = true
                        }
                        .font(.fio(.body, .medium))
                        .accessibilityLabel("\(sw.label.isEmpty ? "Add" : "Edit") the label of \(sw.code)")
                    }
                }
                Text(sw.label.isEmpty ? "No label" : sw.label)
                    .foregroundStyle(sw.label.isEmpty ? .secondary : .primary)
            }
            .alert("Label for \(sw.code)", isPresented: $isEditing) {
                TextField("Kitchen sockets", text: $text)
                    .textInputAutocapitalization(.sentences)
                Button("Cancel", role: .cancel) {}
                Button("Save", action: save)
            }
            .alert("That didn’t save. Try again.", isPresented: $failed) {
                Button("OK", role: .cancel) {}
            }
        }
    }

    private func save() {
        guard let site = model.index?.site else { return }
        var edits = LabelEdits(site)
        edits[sw] = text
        Task { failed = await !model.perform(edits.ops) }
    }
}
