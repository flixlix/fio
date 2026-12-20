import FioKit
import SwiftUI

struct ModuleUnits: LayoutValueKey {
    static let defaultValue = 1
}

struct DINRailLayout: Layout {
    var columns: Int
    var spacing: CGFloat = 3

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let width = proposal.width ?? CGFloat(columns) * 32
        let unit = unitWidth(for: width)
        let height = subviews.map { subview in
            subview.sizeThatFits(ProposedViewSize(width: unit * CGFloat(subview[ModuleUnits.self]), height: nil)).height
        }.max() ?? 0
        return CGSize(width: width, height: height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let unit = unitWidth(for: bounds.width)
        var x = bounds.minX
        for subview in subviews {
            let units = CGFloat(max(1, subview[ModuleUnits.self]))
            let width = unit * units + spacing * (units - 1)
            subview.place(at: CGPoint(x: x, y: bounds.minY), proposal: ProposedViewSize(width: width, height: bounds.height))
            x += width + spacing
        }
    }

    private func unitWidth(for width: CGFloat) -> CGFloat {
        max(0, (width - spacing * CGFloat(columns - 1)) / CGFloat(columns))
    }
}

struct PatchPanelGrid: View {
    let cabinet: Cabinet
    var highlighted: Int?
    var compact = false
    var onTap: ((Int) -> Void)?

    private let columns = Array(repeating: GridItem(.flexible(), spacing: 4), count: 8)

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("\(cabinet.name) · \(plural(slots, "port"))").font(.fio(.caption)).foregroundStyle(.secondary)
            LazyVGrid(columns: columns, spacing: 4) {
                ForEach(1...max(1, slots), id: \.self) { n in
                    cell(n)
                }
            }
            .padding(8)
            .background(Color.fioPatchPanel, in: RoundedRectangle(cornerRadius: 8, style: .continuous))
        }
        .padding(10)
        .background(Color(.secondarySystemBackground), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
    }

    private var slots: Int {
        max(cabinet.portCount, cabinet.ports.map(\.n).max() ?? 0)
    }

    @ViewBuilder
    private func cell(_ n: Int) -> some View {
        let tile = PortTile(
            n: n,
            inUse: !(cabinet.ports.first { $0.n == n }?.device.isEmpty ?? true),
            isHighlighted: highlighted == n,
            isDimmed: compact && highlighted != nil && highlighted != n
        )
        if let onTap {
            Button { onTap(n) } label: { tile }
                .buttonStyle(.borderless)
        } else {
            tile
        }
    }
}

struct PortTile: View {
    let n: Int
    var inUse = false
    var isHighlighted = false
    var isDimmed = false

    var body: some View {
        VStack(spacing: 4) {
            Text("\(n)")
                .font(.fio(.caption2, .medium, mono: true))
                .monospacedDigit()
                .lineLimit(1)
                .minimumScaleFactor(0.7)
                .foregroundStyle(isHighlighted ? Color.fioOff : inUse ? Color.fioPortLabelActive : Color.fioPortLabel)
            Jack(inUse: inUse, isHighlighted: isHighlighted)
                .aspectRatio(1.1, contentMode: .fit)
                .padding(.horizontal, 3)
        }
        .padding(.vertical, 5)
        .frame(maxWidth: .infinity)
        .background(Color.fioPortFace, in: RoundedRectangle(cornerRadius: 5, style: .continuous))
        .overlay {
            RoundedRectangle(cornerRadius: 5, style: .continuous)
                .strokeBorder(isHighlighted ? Color.fioOff : Color.white.opacity(0.06), lineWidth: isHighlighted ? 2 : 0.5)
        }
        .opacity(isDimmed ? 0.4 : 1)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(inUse ? "Port \(n), in use" : "Port \(n)")
    }
}

private struct Jack: View {
    let inUse: Bool
    let isHighlighted: Bool

    var body: some View {
        GeometryReader { proxy in
            let w = proxy.size.width
            let h = proxy.size.height
            ZStack(alignment: .bottom) {
                RoundedRectangle(cornerRadius: 2, style: .continuous)
                    .fill(Color.fioPortHole)
                    .frame(width: w, height: h * 0.78)
                RoundedRectangle(cornerRadius: 1, style: .continuous)
                    .fill(Color.fioPortHole)
                    .frame(width: w * 0.45, height: h * 0.3)
                    .offset(y: -h * 0.7)
                if inUse {
                    Capsule()
                        .fill(isHighlighted ? Color.fioOff : Color.fioNetLED)
                        .frame(width: w * 0.5, height: 2)
                        .offset(y: -3)
                }
            }
            .frame(width: w, height: h, alignment: .bottom)
        }
    }
}
