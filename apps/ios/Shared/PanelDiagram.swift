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
        let height =
            subviews.map { subview in
                subview.sizeThatFits(ProposedViewSize(width: unit * CGFloat(subview[ModuleUnits.self]), height: nil))
                    .height
            }.max() ?? 0
        return CGSize(width: width, height: height)
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let unit = unitWidth(for: bounds.width)
        var x = bounds.minX
        for subview in subviews {
            let units = CGFloat(max(1, subview[ModuleUnits.self]))
            let width = unit * units + spacing * (units - 1)
            subview.place(
                at: CGPoint(x: x, y: bounds.minY), proposal: ProposedViewSize(width: width, height: bounds.height))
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
    var onTap: ((Int) -> Void)?

    private let columns = Array(repeating: GridItem(.flexible(), spacing: 0.5), count: 8)
    private let shape = RoundedRectangle(cornerRadius: 12, style: .continuous)

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("\(cabinet.name) · \(plural(slots, "port"))").font(.fio(.footnote)).foregroundStyle(.secondary)
            LazyVGrid(columns: columns, spacing: 0.5) {
                ForEach(1...max(1, slots), id: \.self) { n in
                    cell(n)
                }
            }
            .background(Color(.separator))
            .clipShape(shape)
            .overlay { shape.strokeBorder(Color(.separator), lineWidth: 0.5) }
        }
    }

    private var slots: Int {
        max(cabinet.portCount, cabinet.ports.map(\.n).max() ?? 0)
    }

    @ViewBuilder
    private func cell(_ n: Int) -> some View {
        let tile = PortTile(
            n: n,
            inUse: !(cabinet.ports.first { $0.n == n }?.device.isEmpty ?? true),
            isHighlighted: highlighted == n
        )
        if let onTap {
            Button {
                onTap(n)
            } label: {
                tile
            }
            .buttonStyle(PressableStyle())
        } else {
            tile
        }
    }
}

struct PortTile: View {
    let n: Int
    var inUse = false
    var isHighlighted = false

    var body: some View {
        Text("P\(n)")
            .font(.fio(.footnote, inUse || isHighlighted ? .semibold : .regular, mono: true))
            .monospacedDigit()
            .lineLimit(1)
            .minimumScaleFactor(0.7)
            .foregroundStyle(isHighlighted ? Color.fioAccent : inUse ? Color.primary : Color(.tertiaryLabel))
            .frame(maxWidth: .infinity, minHeight: 40)
            .background(Color.fioCell)
            .overlay {
                if isHighlighted {
                    RoundedRectangle(cornerRadius: 8, style: .continuous)
                        .strokeBorder(Color.fioAccent, lineWidth: 2)
                        .padding(3)
                }
            }
            .contentShape(Rectangle())
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(inUse ? "Port \(n), in use" : "Port \(n), free")
    }
}
