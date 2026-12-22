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
        GeometryReader { frame in
            ZStack {
                switch kind {
                case .find: FindArt(step: step)
                case .describe: DescribeArt(step: step, height: frame.size.height)
                case .map: MapArt(step: step, height: frame.size.height)
                }
            }
        }
        .aspectRatio(400 / 225, contentMode: .fit)
        .clipShape(RoundedRectangle(cornerRadius: 20, style: .continuous))
        .task(id: isActive) { await play() }
    }

    private func play() async {
        guard isActive else { return }
        if reduceMotion {
            step = 2
            return
        }
        step = 0
        try? await Task.sleep(for: .milliseconds(500))
        guard !Task.isCancelled else { return }
        withAnimation(kind == .find ? .easeIn(duration: 0.2) : .fioSettle) { step = 1 }
        try? await Task.sleep(for: .milliseconds(kind == .find ? 200 : 500))
        guard !Task.isCancelled else { return }
        withAnimation(.fioSettle) { step = 2 }
    }
}

private struct Layer: View {
    let name: String

    init(_ name: String) { self.name = name }

    var body: some View {
        Image(name).resizable()
    }
}

private struct FindArt: View {
    let step: Int

    private let hinge = UnitPoint(x: 0.75, y: 0.5)

    var body: some View {
        Layer("find-base")
        Layer("find-shut")
            .scaleEffect(x: step >= 1 ? 0.001 : 1, anchor: hinge)
        Layer("find-door")
            .scaleEffect(x: step >= 2 ? 1 : 0.001, anchor: hinge)
    }
}

private struct DescribeArt: View {
    let step: Int
    let height: CGFloat

    var body: some View {
        Layer("draw-base")
        Layer("draw-breaker")
            .offset(y: step >= 1 ? 0 : height * -0.12)
            .opacity(step >= 1 ? 1 : 0)
        Layer("draw-label")
            .opacity(step >= 2 ? 1 : 0)
    }
}

private struct MapArt: View {
    let step: Int
    let height: CGFloat

    private let labelCenter = UnitPoint(x: 0.765, y: 0.73)
    private let leverTravel = 0.114

    var body: some View {
        Layer("walk-dark")
        Layer("walk-lit")
            .opacity(step >= 1 ? 0 : 1)
        Layer("walk-lever")
            .offset(y: step >= 1 ? height * leverTravel : 0)
        Layer("walk-label")
            .scaleEffect(step >= 2 ? 1 : 0.92, anchor: labelCenter)
            .opacity(step >= 2 ? 1 : 0)
    }
}
