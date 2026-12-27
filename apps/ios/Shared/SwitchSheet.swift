import FioKit
import SwiftUI

struct SwitchSheet: View {
    let sw: Switch

    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    @State private var edits: SwitchEdits
    @State private var failed = false

    init(sw: Switch, panel: Panel) {
        self.sw = sw
        _edits = State(initialValue: SwitchEdits(sw, in: panel))
    }

    var body: some View {
        NavigationStack {
            Form {
                RowStrip(
                    panel: edits.preview, row: sw.row, state: { $0.id == sw.id ? .off : .todo }, focus: sw.id
                )
                .accessibilityHidden(true)
                .listRowInsets(EdgeInsets())
                .listRowBackground(Color.clear)
                Section {
                    LabeledContent("Code") {
                        TextField("A1", text: $edits.code)
                            .textInputAutocapitalization(.characters)
                            .autocorrectionDisabled()
                            .multilineTextAlignment(.trailing)
                    }
                } footer: {
                    if edits.isCodeTaken { Text("Another switch on this panel has this code.") }
                }
                Section {
                    LabeledContent("Strength") {
                        TextField("Printed on it", text: $edits.rating)
                            .autocorrectionDisabled()
                            .multilineTextAlignment(.trailing)
                    }
                    RatingChoices(choices: sw.type.usualRatings, rating: $edits.rating)
                }
                Section {
                    Stepper(value: $edits.slots, in: edits.allowedSlots) {
                        LabeledContent("Slots wide", value: "\(edits.slots)")
                    }
                    Stepper(value: $edits.gap, in: edits.allowedGap) {
                        LabeledContent("Empty slots before", value: "\(edits.gap)")
                    }
                }
            }
            .navigationTitle(sw.code)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Save", action: save).disabled(!edits.canSave)
                }
            }
            .alert("That didn’t save. Try again.", isPresented: $failed) {
                Button("OK", role: .cancel) {}
            }
        }
        .presentationDetents([.large])
    }

    private func save() {
        Task {
            if await model.perform(edits.ops) {
                dismiss()
            } else {
                failed = true
            }
        }
    }
}

private struct RatingChoices: View {
    let choices: [String]
    @Binding var rating: String

    var body: some View {
        ScrollViewReader { proxy in
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 8) {
                    ForEach(choices, id: \.self) { choice in
                        Button(choice) { rating = choice }
                            .font(.fio(.subheadline, .medium, mono: true))
                            .buttonStyle(.bordered)
                            .buttonBorderShape(.capsule)
                            .tint(choice == rating ? .fioAccent : .secondary)
                            .id(choice)
                            .accessibilityAddTraits(choice == rating ? .isSelected : [])
                    }
                }
            }
            .onAppear { proxy.scrollTo(rating) }
        }
        .contentMargins(.horizontal, 16, for: .scrollContent)
        .listRowInsets(EdgeInsets(top: 8, leading: 0, bottom: 8, trailing: 0))
    }
}
