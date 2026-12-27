import SwiftUI

struct WalkButtons: View {
    let next: String?
    let prefersDone: Bool
    let onNext: () -> Void
    let onDone: () -> Void

    var body: some View {
        if let next {
            ViewThatFits(in: .horizontal) {
                HStack(spacing: 8) { buttons(next) }
                VStack(spacing: 8) { buttons(next) }
            }
        } else {
            PrimaryButton("Done", action: onDone)
        }
    }

    @ViewBuilder
    private func buttons(_ next: String) -> some View {
        if prefersDone {
            SecondaryButton(next, action: onNext)
            PrimaryButton("Done", action: onDone)
        } else {
            SecondaryButton("Done", action: onDone)
            PrimaryButton(next, action: onNext)
        }
    }
}
