import SwiftUI

extension Animation {
    static let fioSettle = Animation.spring(duration: 0.3, bounce: 0)
    static let fioPress = Animation.spring(duration: 0.15, bounce: 0)
}

extension AnyTransition {
    static func fioGrow(reduceMotion: Bool) -> AnyTransition {
        reduceMotion ? .opacity : .scale(scale: 0.9, anchor: .leading).combined(with: .opacity)
    }
}

struct ShrinkOnPress: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(configuration.isPressed ? 0.97 : 1)
            .animation(.fioPress, value: configuration.isPressed)
    }
}

struct DoneNote: View {
    let text: String
    let celebrates: Bool

    var body: some View {
        Label {
            Text(text)
        } icon: {
            Image(systemName: "checkmark.circle.fill")
                .foregroundStyle(Color.fioAccent)
                .symbolEffect(.bounce, value: celebrates)
        }
        .sensoryFeedback(.success, trigger: celebrates) { _, now in now }
    }
}
