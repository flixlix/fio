import FioKit
import SwiftUI

enum SwitchState {
    case todo
    case unsure
    case mapped
    case off
    case dimmed
}

struct SwitchTile: View {
    let sw: Switch
    let state: SwitchState

    var body: some View {
        Text(state == .unsure ? "\(sw.code)?" : sw.code)
            .font(.fio(.subheadline, .semibold, mono: true))
            .monospacedDigit()
            .lineLimit(1)
            .minimumScaleFactor(0.5)
            .padding(.horizontal, 4)
            .foregroundStyle(ink)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .overlay {
                if state == .off {
                    RoundedRectangle(cornerRadius: 11, style: .continuous)
                        .strokeBorder(Color.fioAccent, lineWidth: 2)
                        .padding(1)
                }
            }
            .background(state == .dimmed ? Color(.tertiarySystemFill) : .clear)
            .contentShape(Rectangle())
            .animation(.easeOut(duration: 0.2), value: state)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(accessibilityText)
    }

    private var ink: Color {
        switch state {
        case .off: .fioAccent
        case .todo, .mapped, .unsure: .primary.opacity(0.7)
        case .dimmed: Color(.tertiaryLabel)
        }
    }

    private var accessibilityText: String {
        let kind = sw.type == .breaker ? "" : ", \(sw.type.title)"
        switch state {
        case .off: return "\(sw.code)\(kind), selected"
        case .unsure: return "\(sw.code)\(kind), please check"
        case .mapped: return "\(sw.code)\(kind), mapped"
        case .todo, .dimmed: return "\(sw.code)\(kind)"
        }
    }
}

private struct FreeSlots: View {
    let slots: Int

    var body: some View {
        Text(slots == 1 ? "free" : "\(slots) free")
            .font(.fio(.caption))
            .foregroundStyle(.tertiary)
            .lineLimit(1)
            .minimumScaleFactor(0.6)
            .padding(.horizontal, 4)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .accessibilityLabel(plural(slots, "free slot"))
    }
}

struct PressableStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .background(Color.primary.opacity(configuration.isPressed ? 0.08 : 0))
    }
}

struct RowStrip: View {
    let panel: Panel
    let row: Int
    var state: (Switch) -> SwitchState = { _ in .todo }
    var focus: String?
    var onTap: ((Switch) -> Void)?
    var showsFreeSlots = true
    var height: CGFloat = 52
    var cascade: [String] = []

    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var width: CGFloat = 0
    @State private var taps = 0
    @ScaledMetric(relativeTo: .subheadline) private var minimumSlot: CGFloat = 24
    @ScaledMetric(relativeTo: .subheadline) private var textScale: CGFloat = 1
    private let shape = RoundedRectangle(cornerRadius: 12, style: .continuous)

    private var tileHeight: CGFloat { height * max(1, textScale * 0.75) }
    private var switches: [Switch] { panel.switches.filter { $0.row == row } }
    private var used: Int { switches.slotsUsed }
    private var free: Int { max(0, panel.slotsPerRow - used) }
    private var showsFree: Bool { showsFreeSlots && free > 0 }
    private var columns: Int { max(1, used + (showsFree ? free : 0)) }

    private var contentWidth: CGFloat {
        max(width, CGFloat(columns) * minimumSlot)
    }

    var body: some View {
        ScrollViewReader { proxy in
            ScrollView(.horizontal, showsIndicators: false) {
                DINRailLayout(columns: columns, spacing: 0) {
                    ForEach(switches) { sw in
                        if sw.emptyBefore > 0 {
                            FreeSlots(slots: sw.emptyBefore)
                                .frame(height: tileHeight)
                                .overlay(alignment: .trailing) {
                                    Rectangle().fill(Color(.separator)).frame(width: 0.5)
                                }
                                .layoutValue(key: SwitchSlots.self, value: sw.emptyBefore)
                        }
                        tile(sw)
                            .frame(height: tileHeight)
                            .overlay(alignment: .trailing) {
                                if sw.id != switches.last?.id || showsFree {
                                    Rectangle().fill(Color(.separator)).frame(width: 0.5)
                                }
                            }
                            .id(sw.id)
                            .layoutValue(key: SwitchSlots.self, value: max(1, sw.slots))
                            .transition(entrance(sw))
                    }
                    if showsFree {
                        FreeSlots(slots: free)
                            .frame(height: tileHeight)
                            .layoutValue(key: SwitchSlots.self, value: free)
                    }
                }
                .frame(width: contentWidth, height: tileHeight)
            }
            .scrollDisabled(contentWidth <= width + 1)
            .onAppear { reveal(proxy) }
            .onChange(of: focus) { reveal(proxy) }
            .onChange(of: row) { reveal(proxy) }
        }
        .frame(height: tileHeight)
        .onGeometryChange(for: CGFloat.self) {
            $0.size.width
        } action: {
            width = $0
        }
        .background(Color.fioCell)
        .clipShape(shape)
        .overlay { shape.strokeBorder(Color(.separator), lineWidth: 0.5) }
        .sensoryFeedback(.selection, trigger: taps)
        .accessibilityElement(children: .contain)
        .accessibilityLabel("Row \(row)")
    }

    @ViewBuilder
    private func tile(_ sw: Switch) -> some View {
        let tile = SwitchTile(sw: sw, state: state(sw))
        if let onTap {
            Button {
                taps += 1
                onTap(sw)
            } label: {
                tile
            }
            .buttonStyle(PressableStyle())
        } else {
            tile
        }
    }

    private func entrance(_ sw: Switch) -> AnyTransition {
        let grow = AnyTransition.fioGrow(reduceMotion: reduceMotion)
        guard let index = cascade.firstIndex(of: sw.id) else { return grow }
        let step = min(0.03, 0.3 / Double(cascade.count))
        return grow.animation(.fioSettle.delay(Double(index) * step))
    }

    private func reveal(_ proxy: ScrollViewProxy) {
        guard let focus, contentWidth > width + 1 else { return }
        withAnimation(.snappy) { proxy.scrollTo(focus, anchor: .center) }
    }
}

struct RowStepper: View {
    @Binding var row: Int
    let count: Int

    var body: some View {
        HStack {
            Button {
                withAnimation(.snappy) { row = max(1, row - 1) }
            } label: {
                Image(systemName: "chevron.up").frame(width: 28, height: 28)
            }
            .buttonStyle(.bordered)
            .buttonBorderShape(.circle)
            .disabled(row <= 1)
            .accessibilityLabel("Row above")

            Spacer()
            Text(Position.stepper(row, of: count)).font(.fio(.headline, .semibold))
            Spacer()

            Button {
                withAnimation(.snappy) { row = min(count, row + 1) }
            } label: {
                Image(systemName: "chevron.down").frame(width: 28, height: 28)
            }
            .buttonStyle(.bordered)
            .buttonBorderShape(.circle)
            .disabled(row >= count)
            .accessibilityLabel("Row below")
        }
    }
}
