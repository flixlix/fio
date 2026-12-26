import SwiftUI

struct SwitchSlots: LayoutValueKey {
    static let defaultValue = 1
}

extension CGFloat {
    static let fioTapTarget: CGFloat = 44
}

struct DINRailLayout: Layout {
    var columns: Int
    var spacing: CGFloat = 3

    static func width(columns: Int, slot: CGFloat, spacing: CGFloat = 3) -> CGFloat {
        CGFloat(columns) * slot + CGFloat(max(0, columns - 1)) * spacing
    }

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let width = proposal.width ?? CGFloat(columns) * 32
        let slot = slotWidth(for: width)
        let height =
            subviews.map { subview in
                subview.sizeThatFits(ProposedViewSize(width: slot * CGFloat(subview[SwitchSlots.self]), height: nil))
                    .height
            }.max() ?? 0
        return CGSize(width: width, height: height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let slot = slotWidth(for: bounds.width)
        var x = bounds.minX
        for subview in subviews {
            let slots = CGFloat(max(1, subview[SwitchSlots.self]))
            let width = slot * slots + spacing * (slots - 1)
            subview.place(
                at: CGPoint(x: x, y: bounds.minY), proposal: ProposedViewSize(width: width, height: bounds.height))
            x += width + spacing
        }
    }

    private func slotWidth(for width: CGFloat) -> CGFloat {
        max(0, (width - spacing * CGFloat(columns - 1)) / CGFloat(columns))
    }
}
