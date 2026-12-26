import FioKit
import SwiftUI

struct AddRoomField: View {
    let suggestions: [String]
    var startsFocused = false
    let onPick: (String) -> Void

    @State private var text = ""
    @FocusState private var focused: Bool

    private var query: String { text.trimmingCharacters(in: .whitespacesAndNewlines) }
    private var matches: [String] {
        query.isEmpty ? [] : Suggest.matches(query, in: suggestions).filter { !Suggest.isExact(query, in: [$0]) }
    }

    var body: some View {
        HStack(spacing: 12) {
            Button("Add a room", systemImage: "plus") { focused = true }
                .labelStyle(.iconOnly)
                .accessibilityHidden(true)
            TextField("Add a room", text: $text)
                .textInputAutocapitalization(.sentences)
                .focused($focused)
                .submitLabel(.done)
                .onSubmit { pick(query) }
            if !query.isEmpty {
                Button("Add") { pick(query) }
                    .font(.fio(.body, .medium))
            }
        }
        .buttonStyle(.borderless)
        .onAppear { if startsFocused { focused = true } }
        ForEach(matches, id: \.self) { name in
            Button(name) { pick(name) }
                .tint(.primary)
        }
    }

    private func pick(_ name: String) {
        guard !name.isEmpty else { return }
        onPick(name)
        text = ""
        focused = true
    }
}
