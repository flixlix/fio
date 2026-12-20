import FioKit
import SwiftUI

private struct ModuleUnits: LayoutValueKey {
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

struct PanelDiagram: View {
    let layout: PanelLayout
    var highlighted: Set<String> = []
    var compact = false
    var interactive = true

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            if layout.panel.modules.isEmpty {
                Text("No modules yet.").font(.fio(.footnote)).foregroundStyle(.secondary)
            }
            ForEach(layout.rows) { row in
                Text("Row \(row.number)").font(.fio(.caption)).foregroundStyle(.secondary)
                ZStack {
                    Capsule()
                        .fill(Color(.systemGray4))
                        .frame(height: 10)
                    DINRailLayout(columns: layout.columns) {
                        ForEach(row.modules) { placed in
                            tile(for: placed.module)
                                .layoutValue(key: ModuleUnits.self, value: placed.module.units)
                        }
                    }
                }
            }
        }
        .padding(10)
        .background(Color(.secondarySystemBackground), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
    }

    @ViewBuilder
    private func tile(for module: Module) -> some View {
        let tile = ModuleTile(
            module: module,
            compact: compact,
            isHighlighted: highlighted.contains(module.id),
            isDimmed: compact && !highlighted.isEmpty && !highlighted.contains(module.id)
        )
        if interactive {
            NavigationLink(value: Route.module(module.id)) { tile }
                .buttonStyle(.plain)
        } else {
            tile
        }
    }
}

struct ModuleTile: View {
    let module: Module
    var compact = false
    var isHighlighted = false
    var isDimmed = false

    var body: some View {
        VStack(spacing: compact ? 4 : 6) {
            Text(module.code)
                .font(compact ? .fio(.caption2, .semibold, mono: true) : .fio(.caption, .semibold, mono: true))
                .lineLimit(1)
                .minimumScaleFactor(0.6)
            RoundedRectangle(cornerRadius: 3, style: .continuous)
                .fill(leverColor)
                .frame(width: compact ? 10 : 14, height: compact ? 16 : 24)
            Spacer(minLength: 0)
        }
        .padding(.top, compact ? 5 : 7)
        .frame(maxWidth: .infinity)
        .frame(height: compact ? 54 : 92)
        .background(Color(.systemBackground), in: RoundedRectangle(cornerRadius: 6, style: .continuous))
        .overlay {
            RoundedRectangle(cornerRadius: 6, style: .continuous)
                .strokeBorder(isHighlighted ? Color.fioBreaker : Color(.separator), lineWidth: isHighlighted ? 2 : 1)
        }
        .opacity(isDimmed ? 0.5 : 1)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel([module.code, module.label].filter { !$0.isEmpty }.joined(separator: ", "))
    }

    private var leverColor: Color {
        switch module.type {
        case .breaker: Color(.label)
        case .rcd: .fioRCD
        case .main: .fioMain
        case .other: Color(.systemGray)
        }
    }
}

struct PatchPanelGrid: View {
    let cabinet: Cabinet
    var highlighted: Int?
    var compact = false
    var interactive = true

    private let columns = Array(repeating: GridItem(.flexible(), spacing: 4), count: 12)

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
        if interactive {
            NavigationLink(value: Route.port(cabinetID: cabinet.id, n: n)) { tile }
                .buttonStyle(.plain)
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
        VStack(spacing: 3) {
            Text("\(n)")
                .font(.fio(.caption2, mono: true))
                .monospacedDigit()
                .foregroundStyle(inUse ? Color.fioPortLabelActive : Color.fioPortLabel)
            RoundedRectangle(cornerRadius: 2)
                .fill(Color.fioPortHole)
                .overlay {
                    RoundedRectangle(cornerRadius: 2).strokeBorder(inUse ? Color.fioNet : Color.fioPortEdge, lineWidth: 1)
                }
                .aspectRatio(5 / 4, contentMode: .fit)
                .padding(.horizontal, 4)
        }
        .padding(.vertical, 4)
        .frame(maxWidth: .infinity)
        .background(Color.fioPortFace, in: RoundedRectangle(cornerRadius: 4))
        .overlay {
            if isHighlighted {
                RoundedRectangle(cornerRadius: 4).strokeBorder(Color.fioBreaker, lineWidth: 2)
            }
        }
        .opacity(isDimmed ? 0.45 : 1)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(inUse ? "Port \(n), in use" : "Port \(n)")
    }
}
