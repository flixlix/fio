import FioKit
import SwiftUI

struct RowWidthField: View {
    let panel: Panel
    let row: MeasuredRow

    @Environment(AppModel.self) private var model
    @State private var draft = ""
    @State private var isRefused = false
    @FocusState private var isFocused: Bool

    private var saved: String { panel.rowWidth(slots: row.slots).formatted(.number.grouping(.never)) }

    var body: some View {
        Section {
            HStack {
                Text("Width of row \(row.row)")
                Spacer()
                TextField("Width of row \(row.row)", text: $draft)
                    .keyboardType(.decimalPad)
                    .multilineTextAlignment(.trailing)
                    .monospacedDigit()
                    .focused($isFocused)
                Text("mm")
            }
            .toolbar {
                ToolbarItemGroup(placement: .keyboard) {
                    Spacer()
                    Button("Save") { isFocused = false }
                }
            }
        } footer: {
            if isRefused {
                Text(
                    "That can’t be right for this row. It is usually about \((Panel.usualSlotWidth * Double(row.slots)).formatted()) mm."
                )
                .foregroundStyle(.red)
            } else {
                Text(
                    "Measure from the left edge of \(row.first.code) to the right edge of \(row.last.code), so the labels match your switches exactly."
                )
            }
        }
        .onAppear { draft = saved }
        .onChange(of: saved) { draft = saved }
        .onChange(of: isFocused) { if !isFocused { commit() } }
    }

    private func commit() {
        guard draft != saved else {
            isRefused = false
            return
        }
        let millimetres = Double(draft.replacingOccurrences(of: ",", with: ".")) ?? 0
        guard let width = row.slotWidth(forRowWidth: millimetres) else {
            isRefused = true
            return
        }
        isRefused = false
        Task { await model.saveSlotWidth(width, of: panel.id) }
    }
}
