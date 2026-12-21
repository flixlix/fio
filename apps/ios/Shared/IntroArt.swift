import SwiftUI

struct IntroArt: View {
    enum Kind {
        case find
        case describe
        case map
    }

    let kind: Kind
    let isActive: Bool

    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var step = 0

    var body: some View {
        Group {
            switch kind {
            case .find: FindArt(step: step)
            case .describe: DescribeArt(step: step)
            case .map: MapArt(step: step)
            }
        }
        .task(id: isActive) { await play() }
    }

    private var steps: Int {
        switch kind {
        case .find: 2
        case .describe: 6
        case .map: 2
        }
    }

    private func play() async {
        guard isActive else { return }
        if reduceMotion {
            step = steps
            return
        }
        step = 0
        try? await Task.sleep(for: .milliseconds(350))
        for next in 1...steps {
            guard !Task.isCancelled else { return }
            withAnimation(.spring(duration: 0.45, bounce: kind == .find ? 0.3 : 0)) { step = next }
            try? await Task.sleep(for: .milliseconds(kind == .describe ? 120 : 600))
        }
    }
}

private let ink = Color.primary.opacity(0.85)
private let line: CGFloat = 2.5

private struct FindArt: View {
    let step: Int

    var body: some View {
        ZStack {
            RoundedRectangle(cornerRadius: 14, style: .continuous)
                .fill(Color.fioCell)
                .overlay { RoundedRectangle(cornerRadius: 14, style: .continuous).strokeBorder(ink, lineWidth: line) }
                .overlay { inside.padding(12) }
                .overlay(alignment: .leading) { door }
                .frame(width: 120, height: 140)
                .offset(y: 20)
            Image(systemName: "mappin")
                .font(.system(size: 40, weight: .semibold))
                .foregroundStyle(Color.fioAccent)
                .offset(y: step >= 2 ? -78 : -120)
                .opacity(step >= 2 ? 1 : 0)
        }
    }

    private var inside: some View {
        VStack(spacing: 8) {
            ForEach(0..<3, id: \.self) { _ in
                HStack(spacing: 3) {
                    ForEach(0..<5, id: \.self) { _ in
                        RoundedRectangle(cornerRadius: 2).fill(Color(.tertiaryLabel)).frame(height: 22)
                    }
                }
            }
        }
    }

    private var door: some View {
        RoundedRectangle(cornerRadius: 14, style: .continuous)
            .fill(Color.fioCell)
            .overlay { RoundedRectangle(cornerRadius: 14, style: .continuous).strokeBorder(ink, lineWidth: line) }
            .overlay(alignment: .trailing) {
                Capsule().fill(ink).frame(width: 4, height: 22).padding(.trailing, 12)
            }
            .rotation3DEffect(
                .degrees(step >= 1 ? -72 : 0), axis: (x: 0, y: 1, z: 0), anchor: .leading, perspective: 0.6)
    }
}

private struct DescribeArt: View {
    let step: Int

    var body: some View {
        HStack(spacing: 0) {
            ForEach(0..<6, id: \.self) { index in
                ZStack {
                    if index < step {
                        Text("A\(index + 1)")
                            .font(.fio(.subheadline, .semibold, mono: true))
                            .foregroundStyle(index == step - 1 ? Color.fioAccent : Color.secondary)
                            .transition(.scale(scale: 0.9, anchor: .leading).combined(with: .opacity))
                    }
                }
                .frame(width: 40, height: 64)
                .overlay(alignment: .trailing) {
                    if index < 5 { Rectangle().fill(Color(.separator)).frame(width: 1) }
                }
            }
        }
        .background(Color.fioCell, in: RoundedRectangle(cornerRadius: 14, style: .continuous))
        .overlay { RoundedRectangle(cornerRadius: 14, style: .continuous).strokeBorder(ink, lineWidth: line) }
    }
}

private struct MapArt: View {
    let step: Int

    private var isOff: Bool { step >= 1 }

    var body: some View {
        VStack(spacing: 22) {
            HStack(spacing: 44) {
                lever
                Image(systemName: isOff ? "lightbulb" : "lightbulb.max.fill")
                    .font(.system(size: 52, weight: .regular))
                    .foregroundStyle(isOff ? Color(.tertiaryLabel) : ink)
                    .contentTransition(.symbolEffect(.replace))
                    .frame(width: 70)
            }
            Text("A3 · Hall light")
                .font(.fio(.footnote, .semibold, mono: true))
                .padding(.horizontal, 12)
                .padding(.vertical, 6)
                .background(Color.fioCell, in: Capsule())
                .overlay { Capsule().strokeBorder(Color.fioAccent, lineWidth: 1.5) }
                .scaleEffect(step >= 2 ? 1 : 0.9)
                .opacity(step >= 2 ? 1 : 0)
        }
    }

    private var lever: some View {
        RoundedRectangle(cornerRadius: 12, style: .continuous)
            .fill(Color.fioCell)
            .overlay { RoundedRectangle(cornerRadius: 12, style: .continuous).strokeBorder(ink, lineWidth: line) }
            .overlay {
                RoundedRectangle(cornerRadius: 6, style: .continuous)
                    .fill(isOff ? Color.fioOff : ink)
                    .frame(width: 22, height: 34)
                    .offset(y: isOff ? 18 : -18)
            }
            .frame(width: 56, height: 100)
    }
}
