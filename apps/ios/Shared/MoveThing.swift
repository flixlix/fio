import FioKit
import SwiftUI

struct MoveThing: View {
    let sw: Switch
    let panel: Panel
    let things: [Thing]
    let index: SiteIndex

    @Environment(AppModel.self) private var model
    @State private var moving = false

    var body: some View {
        if !model.usesSingleStack, !things.isEmpty, !index.othersToTry(insteadOf: sw, for: things).isEmpty {
            Button(things.count == 1 ? "Move \(things[0].name)" : "Move something") { moving = true }
                .font(.fio(.body, .medium))
                .multilineTextAlignment(.leading)
                .sheet(isPresented: $moving) {
                    WrongSwitchSheet(sw: sw, panel: panel, things: things, index: index)
                }
        }
    }
}
