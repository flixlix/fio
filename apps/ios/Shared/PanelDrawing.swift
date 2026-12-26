import FioKit
import SwiftUI

struct PanelDrawing: View {
    let panel: Panel
    let index: SiteIndex
    let selected: Switch?
    let onTap: (Switch) -> Void

    @State private var width: CGFloat = 0
    @State private var taps = 0
    @ScaledMetric(relativeTo: .footnote) private var minimumSlot: CGFloat = 26
    @ScaledMetric(relativeTo: .footnote) private var textScale: CGFloat = 1

    private let padding: CGFloat = 10
    private let rowInset: CGFloat = 3

    private var layout: PanelLayout { PanelLayout(panel) }
    private var rowHeight: CGFloat { (layout.rows.count > 5 ? 56 : 80) * max(1, textScale * 0.75) }

    var body: some View {
        let layout = layout
        let connected = selected.map(index.connected) ?? []
        let content = max(
            width,
            DINRailLayout.width(columns: layout.columns, slot: max(.fioTapTarget, minimumSlot))
                + (padding + rowInset) * 2)
        ScrollView(.horizontal) {
            VStack(spacing: padding) {
                ForEach(layout.rows) { row in
                    PanelDrawingRow(row: row, columns: layout.columns, height: rowHeight, inset: rowInset) { sw in
                        Button {
                            taps += 1
                            onTap(sw)
                        } label: {
                            PanelTile(sw: sw, look: look(of: sw, connected))
                        }
                        .buttonStyle(PressableStyle())
                        .accessibilityLabel("\(sw.code), \(index.name(of: sw))")
                        .accessibilityAddTraits(sw.id == selected?.id ? .isSelected : [])
                        .id(sw.id)
                    }
                    .accessibilityElement(children: .contain)
                    .accessibilityLabel(Position.stepper(row.number, of: layout.rows.count))
                }
            }
            .padding(padding)
            .frame(width: content)
        }
        .scrollDisabled(content <= width + 1)
        .scrollIndicatorsFlash(onAppear: true)
        .onGeometryChange(for: CGFloat.self) {
            $0.size.width
        } action: {
            width = $0
        }
        .background(
            Color(.secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 22, style: .continuous)
        )
        .clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
        .sensoryFeedback(.selection, trigger: taps)
        .animation(.easeOut(duration: 0.2), value: selected?.id)
    }

    private func look(of sw: Switch, _ connected: Set<String>) -> PanelTile.Look {
        if sw.id == selected?.id { return .selected }
        if connected.isEmpty { return .plain }
        return connected.contains(sw.id) ? .connected : .faded
    }
}

private struct PanelDrawingRow<Tile: View>: View {
    let row: PanelRow
    let columns: Int
    let height: CGFloat
    let inset: CGFloat
    @ViewBuilder let tile: (Switch) -> Tile

    var body: some View {
        DINRailLayout(columns: columns) {
            ForEach(row.switches) { placed in
                if placed.sw.emptyBefore > 0 {
                    Color.clear
                        .frame(height: height)
                        .layoutValue(key: SwitchSlots.self, value: placed.sw.emptyBefore)
                }
                tile(placed.sw)
                    .frame(height: height)
                    .layoutValue(key: SwitchSlots.self, value: max(1, placed.sw.slots))
            }
        }
        .frame(maxWidth: .infinity, minHeight: height)
        .padding(inset)
        .background(Color(.systemGroupedBackground), in: RoundedRectangle(cornerRadius: 10, style: .continuous))
    }
}

struct PanelTile: View {
    enum Look {
        case plain
        case selected
        case connected
        case faded
    }

    let sw: Switch
    let look: Look

    private let shape = RoundedRectangle(cornerRadius: 7, style: .continuous)

    var body: some View {
        Text(sw.code)
            .font(.fio(.footnote, .semibold, mono: true))
            .monospacedDigit()
            .lineLimit(1)
            .minimumScaleFactor(0.6)
            .padding(.horizontal, 1)
            .foregroundStyle(ink)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background {
                if look != .faded {
                    shape.fill(Color.fioCell)
                        .shadow(
                            color: .black.opacity(look == .connected ? 0.18 : 0.08), radius: look == .connected ? 4 : 1,
                            y: 1)
                }
            }
            .overlay {
                if look == .selected { shape.strokeBorder(Color.fioAccent, lineWidth: 2) }
            }
            .contentShape(Rectangle())
    }

    private var ink: Color {
        switch look {
        case .selected: .fioAccent
        case .plain, .connected: .primary
        case .faded: .secondary
        }
    }
}
