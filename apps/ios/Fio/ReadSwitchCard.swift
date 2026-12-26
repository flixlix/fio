import FioKit
import SwiftUI

struct ReadSwitchCard: View {
    let sw: Switch
    let doubts: Set<ReadingDoubt>
    let fill: RowFill
    let onChange: (SwitchPatch) -> Void
    let onAdd: (Bool) -> Void
    let onRemove: () -> Void

    @FocusState private var isTyping: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text(sw.code).font(.fio(.headline, .semibold))
                    if !details.isEmpty {
                        Text(details).font(.fio(.footnote)).foregroundStyle(.secondary)
                    }
                }
                Spacer()
                Menu("Change \(sw.code)", systemImage: "ellipsis.circle") {
                    if fill.freeSlots(inRow: sw.row) > 0 || hasRoom {
                        Button("Add a breaker before it", systemImage: "arrow.left") { onAdd(true) }
                        Button("Add a breaker after it", systemImage: "arrow.right") { onAdd(false) }
                    }
                    Button("Not a switch", systemImage: "trash", role: .destructive, action: onRemove)
                }
                .labelStyle(.iconOnly)
                .frame(minWidth: 44, minHeight: 44)
            }
            if let question {
                Label(question, systemImage: "questionmark.circle")
                    .font(.fio(.callout, .medium))
                    .foregroundStyle(Color.fioAccent)
            }
            VStack(alignment: .leading, spacing: 4) {
                Text("Label on the panel").font(.fio(.footnote)).foregroundStyle(.secondary)
                TextField("None", text: Binding(get: { sw.label }, set: { rename($0) }), axis: .vertical)
                    .textInputAutocapitalization(.sentences)
                    .autocorrectionDisabled()
                    .submitLabel(.done)
                    .focused($isTyping)
            }
            Divider()
            Stepper(
                value: Binding(get: { sw.slots }, set: { onChange(SwitchPatch(slots: $0)) }),
                in: fill.allowedSlots(for: sw)
            ) {
                LabeledContent("Slots wide", value: "\(sw.slots)")
            }
            Stepper(
                value: Binding(get: { sw.emptyBefore }, set: { onChange(SwitchPatch(gap: $0)) }),
                in: fill.allowedGap(for: sw)
            ) {
                LabeledContent("Empty slots before", value: "\(sw.emptyBefore)")
            }
        }
        .padding(16)
        .background(
            Color(.secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 16, style: .continuous)
        )
    }

    private func rename(_ text: String) {
        if text.contains(where: \.isNewline) { isTyping = false }
        let label = text.split(whereSeparator: \.isNewline).joined(separator: " ")
        if label != sw.label { onChange(SwitchPatch(label: label)) }
    }

    private var hasRoom: Bool {
        fill.switches(inRow: sw.row).contains { $0.emptyBefore > 0 }
    }

    private var details: String {
        [sw.type.name, sw.rating].filter { !$0.isEmpty }.joined(separator: ", ")
    }

    private var question: String? {
        switch (doubts.contains(.label), doubts.contains(.width)) {
        case (true, true): "Check its label and width"
        case (true, false): sw.label.isEmpty ? "fio couldn’t read its label" : "Check its label"
        case (false, true): "Check its width and the empty slots before it"
        case (false, false): nil
        }
    }
}
