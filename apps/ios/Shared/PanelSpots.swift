import FioKit
import SwiftUI

struct PanelSpots {
    let canTrade: (Switch) -> Bool
    let canPut: (_ row: Int, _ slot: Int) -> Bool
    let put: (_ row: Int, _ slot: Int) -> Void
}

struct EmptySlot: View {
    let row: Int
    let slot: Int
    let spots: PanelSpots?

    private let shape = RoundedRectangle(cornerRadius: 7, style: .continuous)

    var body: some View {
        if let spots, spots.canPut(row, slot) {
            Button {
                spots.put(row, slot)
            } label: {
                shape.fill(Color.fioAccent.opacity(0.1))
                    .strokeBorder(Color.fioAccent.opacity(0.5), style: StrokeStyle(lineWidth: 1, dash: [4, 3]))
                    .contentShape(Rectangle())
            }
            .buttonStyle(PressableStyle())
            .accessibilityLabel("Row \(row), empty slot \(slot)")
        } else {
            shape.strokeBorder(Color(.separator).opacity(0.5), lineWidth: 1)
                .accessibilityHidden(true)
        }
    }
}
