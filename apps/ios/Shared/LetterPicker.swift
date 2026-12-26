import SwiftUI

struct LetterPicker: View {
    let choices: [String]
    @Binding var letter: String

    var body: some View {
        Picker("Codes", selection: $letter) {
            ForEach(choices, id: \.self) { Text("\($0)1, \($0)2, \($0)3…").tag($0) }
        }
        .pickerStyle(.menu)
        .tint(.secondary)
    }
}
