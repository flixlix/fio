import SwiftUI

struct PrintChoices: View {
    @Binding var labels: Bool
    @Binding var table: Bool
    @Binding var code: Bool
    let isSignedIn: Bool
    let note: String

    var body: some View {
        Section {
            Toggle(isOn: $labels) {
                PrintChoiceLabel(title: "Labels", help: "Strips to cut out and stick under your switches.") {
                    LabelsDrawing().opacity(labels ? 1 : 0.4)
                }
            }
        }
        .toggleStyle(CheckRowStyle())
        Section {
            Toggle(isOn: $table) {
                PrintChoiceLabel(title: "Table", help: "Every switch and what it feeds, for the panel door.") {
                    TableDrawing(hasCode: isSignedIn && code).opacity(table ? 1 : 0.4)
                }
            }
            if isSignedIn {
                Toggle("With a QR code", isOn: $code)
                    .padding(.leading, 36)
                    .disabled(!table)
            }
        } footer: {
            Text(note)
        }
        .toggleStyle(CheckRowStyle())
    }
}

private struct PrintChoiceLabel<Drawing: View>: View {
    let title: String
    let help: String
    @ViewBuilder let drawing: Drawing

    @Environment(\.dynamicTypeSize) private var textSize

    var body: some View {
        let layout =
            textSize.isAccessibilitySize
            ? AnyLayout(VStackLayout(alignment: .leading, spacing: 12))
            : AnyLayout(HStackLayout(alignment: .top, spacing: 12))
        layout {
            VStack(alignment: .leading, spacing: 4) {
                Text(title)
                Text(help).font(.fio(.footnote)).foregroundStyle(.secondary)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            drawing.frame(width: 112).accessibilityHidden(true)
        }
        .padding(.vertical, 4)
    }
}
