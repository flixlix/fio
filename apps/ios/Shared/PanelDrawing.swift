import FioKit
import SwiftUI

struct PanelDrawing: View {
    let panel: Panel
    let index: SiteIndex
    let selected: Switch?
    var margin: CGFloat = 16
    let onTap: (Switch) -> Void
    var onAdd: ((Int) -> Void)?
    var spots: PanelSpots?

    @State private var width: CGFloat = 0
    @State private var taps = 0
    @State private var position = ScrollPosition(edge: .leading)
    @State private var atStart = true
    @ScaledMetric(relativeTo: .footnote) private var minimumSlot: CGFloat = 34
    @ScaledMetric(relativeTo: .footnote) private var textScale: CGFloat = 1

    private let padding: CGFloat = 10
    private let rowInset: CGFloat = 3
    private let shape = RoundedRectangle(cornerRadius: 22, style: .continuous)

    private var layout: PanelLayout { PanelLayout(panel) }
    private var rowHeight: CGFloat { (layout.rows.count > 5 ? 96 : 112) * max(1, textScale * 0.75) }

    var body: some View {
        let layout = layout
        let connected = selected.map(index.connected) ?? []
        let visible = max(0, width - margin * 2)
        let content = max(
            visible,
            DINRailLayout.width(columns: layout.columns, slot: max(.fioTapTarget, minimumSlot))
                + (padding + rowInset) * 2)
        let scrolls = content > visible + 1
        ScrollView(.horizontal) {
            VStack(spacing: padding) {
                ForEach(layout.rows) { row in
                    PanelDrawingRow(
                        row: row, columns: layout.columns, height: rowHeight, inset: rowInset, spots: spots
                    ) { sw in
                        let name = index.name(of: sw)
                        Button {
                            taps += 1
                            onTap(sw)
                        } label: {
                            PanelTile(sw: sw, name: name, look: look(of: sw, connected))
                        }
                        .buttonStyle(PressableStyle())
                        .disabled(spots.map { !$0.canTrade(sw) } ?? false)
                        .accessibilityLabel("\(sw.code), \(name)")
                        .accessibilityHint(spots?.canTrade(sw) == true ? "Trades places" : "")
                        .accessibilityAddTraits(sw.id == selected?.id ? .isSelected : [])
                        .id(sw.id)
                    }
                    .overlay(alignment: .leading) {
                        if row.switches.isEmpty, let onAdd {
                            Button("Add a switch") { onAdd(row.number) }
                                .font(.fio(.body, .medium))
                                .buttonStyle(.bordered)
                                .buttonBorderShape(.capsule)
                                .background(Color(.systemGroupedBackground), in: Capsule())
                                .padding(.leading, 16)
                        }
                    }
                    .accessibilityElement(children: .contain)
                    .accessibilityLabel(Position.stepper(row.number, of: layout.rows.count))
                }
            }
            .padding(padding)
            .frame(width: content)
            .background(Color(.secondarySystemGroupedBackground), in: shape)
        }
        .contentMargins(.horizontal, margin, for: .scrollContent)
        .scrollPosition($position)
        .scrollDisabled(!scrolls)
        .scrollIndicatorsFlash(onAppear: true)
        .onScrollGeometryChange(for: Bool.self) {
            $0.contentOffset.x + $0.contentInsets.leading < 8
        } action: { _, isAtStart in
            atStart = isAtStart
        }
        .onGeometryChange(for: CGFloat.self) {
            $0.size.width
        } action: {
            width = $0
        }
        .overlay(alignment: .trailing) {
            if scrolls, atStart, selected == nil || spots != nil {
                MoreToTheRight { withAnimation(.snappy) { position.scrollTo(x: visible * 0.8) } }
                    .transition(.opacity)
            }
        }
        .sensoryFeedback(.selection, trigger: taps)
        .animation(.easeOut(duration: 0.2), value: selected?.id)
        .animation(.easeOut(duration: 0.2), value: atStart)
    }

    private func look(of sw: Switch, _ connected: Set<String>) -> PanelTile.Look {
        if sw.id == selected?.id { return .selected }
        if let spots { return spots.canTrade(sw) ? .plain : .faded }
        if connected.isEmpty { return .plain }
        return connected.contains(sw.id) ? .connected : .faded
    }
}

private struct PanelDrawingRow<Tile: View>: View {
    let row: PanelRow
    let columns: Int
    let height: CGFloat
    let inset: CGFloat
    let spots: PanelSpots?
    @ViewBuilder let tile: (Switch) -> Tile

    var body: some View {
        DINRailLayout(columns: columns) {
            ForEach(row.switches) { placed in
                emptySlots(from: placed.slot - placed.sw.emptyBefore, count: placed.sw.emptyBefore)
                tile(placed.sw)
                    .frame(height: height)
                    .layoutValue(key: SwitchSlots.self, value: max(1, placed.sw.slots))
            }
            emptySlots(from: row.usedSlots + 1, count: columns - row.usedSlots)
        }
        .frame(maxWidth: .infinity, minHeight: height)
        .padding(inset)
        .background(Color(.systemGroupedBackground), in: RoundedRectangle(cornerRadius: 10, style: .continuous))
    }

    private func emptySlots(from first: Int, count: Int) -> some View {
        ForEach(first..<first + max(0, count), id: \.self) { slot in
            EmptySlot(row: row.number, slot: slot, spots: spots).frame(height: height)
        }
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
    let name: String
    let look: Look

    private let shape = RoundedRectangle(cornerRadius: 7, style: .continuous)

    var body: some View {
        VStack(spacing: 2) {
            if sw.slots > 1 {
                label.lineLimit(3).frame(maxWidth: .infinity, maxHeight: .infinity)
            } else {
                GeometryReader { space in
                    label.lineLimit(2)
                        .frame(width: space.size.height, height: space.size.width)
                        .rotationEffect(.degrees(-90))
                        .position(x: space.size.width / 2, y: space.size.height / 2)
                }
            }
            Text(sw.code)
                .font(.fio(.caption2, .medium, mono: true))
                .lineLimit(1)
                .minimumScaleFactor(0.6)
                .foregroundStyle(look == .selected ? Color.fioAccent : .secondary)
        }
        .padding(4)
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

    private var label: some View {
        Text(name)
            .font(.fio(.footnote, .semibold))
            .multilineTextAlignment(.center)
            .minimumScaleFactor(0.7)
            .foregroundStyle(ink)
    }

    private var ink: Color {
        switch look {
        case .selected: .fioAccent
        case .plain, .connected: .primary
        case .faded: .secondary
        }
    }
}
