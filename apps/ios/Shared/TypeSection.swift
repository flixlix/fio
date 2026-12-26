import FioKit
import SwiftUI

struct TypeSection: View {
    let sw: Switch
    let panelID: String

    @Environment(AppModel.self) private var model
    @State private var failed = false

    private var isSet: Bool { sw.type != .breaker }

    var body: some View {
        if !model.usesSingleStack {
            VStack(alignment: .leading, spacing: 14) {
                HStack {
                    Text("Type").font(.fio(.headline, .semibold))
                    Spacer()
                    Menu(isSet ? "Change" : "Choose") {
                        option(.main, hint: "Turns everything on this panel off")
                        option(.rcd, hint: "The one with the test button")
                        option(.other)
                        if isSet {
                            Divider()
                            Button("No type") { set(.breaker) }
                        }
                    }
                    .font(.fio(.body, .medium))
                    .accessibilityLabel("\(isSet ? "Change" : "Choose") the type of \(sw.code)")
                }
                Text(isSet ? sw.type.title : "Nothing set")
                    .foregroundStyle(isSet ? .primary : .secondary)
            }
            .alert("That didn’t save. Try again.", isPresented: $failed) {
                Button("OK", role: .cancel) {}
            }
        }
    }

    private func option(_ type: SwitchType, hint: String? = nil) -> some View {
        Button {
            set(type)
        } label: {
            Text(type.title)
            if let hint { Text(hint) }
            if sw.type == type { Image(systemName: "checkmark") }
        }
    }

    private func set(_ type: SwitchType) {
        guard type != sw.type else { return }
        let op = SiteOp.switchUpdate(panelId: panelID, switchId: sw.id, patch: SwitchPatch(type: type))
        Task { failed = await !model.perform([op]) }
    }
}
