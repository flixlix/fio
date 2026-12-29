import SwiftUI

struct MoreToTheRight: View {
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            Image(systemName: "chevron.right")
                .font(.body.weight(.semibold))
                .foregroundStyle(Color.fioAccent)
                .frame(width: .fioTapTarget, height: .fioTapTarget)
                .background(.regularMaterial, in: Circle())
                .shadow(color: .black.opacity(0.18), radius: 6, y: 2)
        }
        .buttonStyle(.plain)
        .padding(.trailing, 6)
        .accessibilityLabel("Show more switches to the right")
    }
}
