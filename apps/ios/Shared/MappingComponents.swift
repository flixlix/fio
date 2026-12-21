import FioKit
import SwiftUI

enum SwitchState {
    case todo
    case mapped
    case off
    case dimmed
}

struct SwitchTile: View {
    let module: Module
    let state: SwitchState

    var body: some View {
        Text(module.code)
            .font(.fio(.footnote, .semibold, mono: true))
            .monospacedDigit()
            .lineLimit(1)
            .minimumScaleFactor(0.5)
            .padding(.horizontal, state == .off ? 6 : 2)
            .foregroundStyle(ink)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .overlay {
                if state == .off {
                    RoundedRectangle(cornerRadius: 8, style: .continuous)
                        .strokeBorder(Color.fioAccent, lineWidth: 2)
                        .padding(2)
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
        case .todo, .mapped: .secondary
        case .dimmed: Color(.tertiaryLabel)
        }
    }

    private var accessibilityText: String {
        let kind = module.type == .breaker ? "" : ", \(module.type.title)"
        switch state {
        case .off: return "\(module.code)\(kind), selected"
        case .mapped: return "\(module.code)\(kind), mapped"
        case .todo, .dimmed: return "\(module.code)\(kind)"
        }
    }
}

private struct FreeSlots: View {
    let units: Int

    var body: some View {
        Text(units == 1 ? "free" : "\(units) free")
            .font(.fio(.caption))
            .foregroundStyle(.tertiary)
            .lineLimit(1)
            .minimumScaleFactor(0.6)
            .padding(.horizontal, 4)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .accessibilityLabel(plural(units, "free slot"))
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
    var state: (Module) -> SwitchState = { _ in .todo }
    var focus: String?
    var onTap: ((Module) -> Void)?
    var showsFreeSlots = true
    var height: CGFloat = 52

    @State private var width: CGFloat = 0
    @State private var taps = 0
    private let minimumSlot: CGFloat = 24
    private let shape = RoundedRectangle(cornerRadius: 12, style: .continuous)

    private var modules: [Module] { panel.modules.filter { $0.row == row } }
    private var used: Int { modules.reduce(0) { $0 + max(1, $1.units) } }
    private var free: Int { max(0, panel.unitsPerRow - used) }
    private var showsFree: Bool { showsFreeSlots && free > 0 }
    private var columns: Int { max(1, used + (showsFree ? free : 0)) }

    private var contentWidth: CGFloat {
        max(width, CGFloat(columns) * minimumSlot)
    }

    var body: some View {
        ScrollViewReader { proxy in
            ScrollView(.horizontal, showsIndicators: false) {
                DINRailLayout(columns: columns, spacing: 0) {
                    ForEach(modules) { module in
                        tile(module)
                            .frame(height: height)
                            .overlay(alignment: .trailing) {
                                if module.id != modules.last?.id || showsFree {
                                    Rectangle().fill(Color(.separator)).frame(width: 0.5)
                                }
                            }
                            .id(module.id)
                            .layoutValue(key: ModuleUnits.self, value: max(1, module.units))
                    }
                    if showsFree {
                        FreeSlots(units: free)
                            .frame(height: height)
                            .layoutValue(key: ModuleUnits.self, value: free)
                    }
                }
                .frame(width: contentWidth, height: height)
            }
            .scrollDisabled(contentWidth <= width + 1)
            .onAppear { reveal(proxy) }
            .onChange(of: focus) { reveal(proxy) }
            .onChange(of: row) { reveal(proxy) }
        }
        .frame(height: height)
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
    private func tile(_ module: Module) -> some View {
        let tile = SwitchTile(module: module, state: state(module))
        if let onTap {
            Button {
                taps += 1
                onTap(module)
            } label: {
                tile
            }
            .buttonStyle(PressableStyle())
        } else {
            tile
        }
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
            VStack(spacing: 2) {
                Text(Position.stepper(row, of: count)).font(.fio(.headline, .semibold))
                Text("counting from the top").font(.fio(.footnote)).foregroundStyle(.secondary)
            }
            .accessibilityElement(children: .combine)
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
