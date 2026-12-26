import FioKit
import SwiftUI

struct RowWidthField: View {
    static let rowID = "rowWidth"

    let panel: Panel
    let row: MeasuredRow
    @Binding var isSaving: Bool
    @FocusState.Binding var isFocused: Bool

    @Environment(AppModel.self) private var model
    @State private var draft = ""
    @State private var isRefused = false

    private var saved: String { panel.rowWidth(slots: row.slots).formatted(.number.grouping(.never)) }

    private var note: String {
        guard isRefused else {
            return
                "Measure from the left edge of \(row.first.code) to the right edge of \(row.last.code), so the labels match your switches exactly."
        }
        let usual = (Panel.usualSlotWidth * Double(row.slots)).formatted()
        return "That can’t be right for this row. It is usually about \(usual) mm."
    }

    var body: some View {
        Section {
            VStack(alignment: .leading, spacing: 6) {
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
                Text(note)
                    .font(.fio(.footnote))
                    .foregroundStyle(isRefused ? Color.red : Color.secondary)
            }
            .id(Self.rowID)
        }
        .onAppear { draft = saved }
        .onChange(of: saved) { draft = saved }
        .onChange(of: isFocused) { if !isFocused { commit() } }
        .onDisappear { commit() }
    }

    private func commit() {
        guard !isSaving else { return }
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
        guard width != panel.slotWidth else {
            draft = saved
            return
        }
        isSaving = true
        Task {
            await model.saveSlotWidth(width, of: panel.id)
            isSaving = false
        }
    }
}
