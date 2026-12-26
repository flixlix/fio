import FioKit
import SwiftUI

struct LabelRow: View {
    let sw: Switch
    let isChanged: Bool
    @Binding var text: String
    let focused: FocusState<String?>.Binding
    let onNext: () -> Void

    var body: some View {
        HStack(alignment: .firstTextBaseline, spacing: 12) {
            Text(sw.code)
                .font(.fio(.body, .semibold, mono: true))
                .frame(minWidth: 40, alignment: .leading)
            VStack(alignment: .leading, spacing: 2) {
                TextField("No label", text: $text, axis: .vertical)
                    .textInputAutocapitalization(.sentences)
                    .submitLabel(.next)
                    .onChange(of: text) { old, new in keepOneLine(old, new) }
                    .focused(focused, equals: sw.id)
                    .accessibilityLabel("Label of \(sw.code)")
                if isChanged, !sw.label.isEmpty {
                    Text(sw.label)
                        .font(.fio(.footnote))
                        .foregroundStyle(.secondary)
                        .accessibilityLabel("Was \(sw.label)")
                }
            }
        }
    }

    private func keepOneLine(_ old: String, _ new: String) {
        guard new.contains(where: \.isNewline) else { return }
        guard new.filter({ !$0.isNewline }) == old else {
            text = new.split(whereSeparator: \.isNewline).joined(separator: " ")
            return
        }
        text = old
        onNext()
    }
}
