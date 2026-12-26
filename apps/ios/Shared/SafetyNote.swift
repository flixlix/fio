import SwiftUI

struct SafetyNote: View {
    var body: some View {
        Label(
            "Check with a voltage tester before you touch any wires.",
            systemImage: "exclamationmark.triangle"
        )
        .font(.fio(.footnote))
        .foregroundStyle(.secondary)
    }
}
