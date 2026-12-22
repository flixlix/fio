import FioKit
import SwiftUI

struct OneThingView: View {
    @Environment(AppModel.self) private var model
    @Environment(SiteEditor.self) private var editor
    @State private var name = ""
    @State private var kind: ThingKind?
    @State private var place = OneThingPlace()
    @State private var saving = false
    @State private var failed = false

    private var trimmed: String { name.trimmingCharacters(in: .whitespacesAndNewlines) }

    private var words: String {
        let panel = Panel.upTo(place, with: Thing(id: "preview", roomId: nil, name: name, kind: .appliance))
        guard let sw = panel.switches.last else { return "" }
        return Position.sentence(sw, in: panel, panelCount: 1)
    }

    var body: some View {
        Form {
            Section("1. What are you looking for?") {
                TextField("Water heater, kitchen lamp…", text: $name)
                KindPicker(kind: $kind)
                if !trimmed.isEmpty, kind == nil {
                    Text("Is it a socket, a light or an appliance?").foregroundStyle(.secondary)
                }
            }
            Section("2. Switch it off at the panel") {
                Text("Try the switches one by one, and switch each back on, until it goes off.")
                SaveWorkNote()
            }
            Section("3. Where is that switch?") {
                Stepper(value: $place.rowCount, in: 1...12) {
                    LabeledContent("Rows on the panel", value: "\(place.rowCount)")
                }
                if place.rowCount > 1 {
                    Stepper(value: $place.row, in: 1...place.rowCount) {
                        LabeledContent("Its row, from the top", value: "\(place.row)")
                    }
                }
                Stepper(value: $place.nth, in: 1...24) {
                    LabeledContent("Switch, from the left", value: "\(place.nth)")
                }
                Text(words).font(.fio(.body, .semibold))
            }
        }
        .navigationTitle("Map just one thing")
        .navigationBarTitleDisplayMode(.inline)
        .flowChrome()
        .flowBottomBar {
            PrimaryButton("Save", action: save)
                .disabled(trimmed.isEmpty || kind == nil || saving)
        }
        .onChange(of: place.rowCount) { _, rows in place.row = min(place.row, rows) }
        .alert("That didn’t save. Try again.", isPresented: $failed) {
            Button("OK", role: .cancel) {}
        }
    }

    private func save() {
        guard let kind, !trimmed.isEmpty else { return }
        let thing = Thing(id: FioID.make("thing"), roomId: nil, name: trimmed, kind: kind)
        let panel = Panel.upTo(place, with: thing)
        saving = true
        Task {
            failed = await !model.start(editor.site, with: panel, showing: thing)
            saving = false
        }
    }
}
