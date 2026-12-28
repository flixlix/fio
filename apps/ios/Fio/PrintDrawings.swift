import SwiftUI

struct LabelsDrawing: View {
    var body: some View {
        VStack(alignment: .leading, spacing: 7) {
            Bar(width: 32, isDark: true)
            ForEach(StripBars.rows, id: \.self) { StripBars(slots: $0) }
        }
        .modifier(SheetOutline(width: 112, height: 79))
    }
}

struct TableDrawing: View {
    let hasCode: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: 7) {
            HStack(alignment: .top, spacing: 0) {
                VStack(alignment: .leading, spacing: 4) {
                    Bar(width: 24, isDark: true)
                    Bar(width: 32)
                    Bar(width: 20)
                }
                Spacer(minLength: 0)
                Image(systemName: "qrcode")
                    .font(.system(size: 22))
                    .foregroundStyle(.primary.opacity(0.7))
                    .opacity(hasCode ? 1 : 0)
            }
            TableBars()
        }
        .modifier(SheetOutline(width: 79, height: 112))
    }
}

private struct SheetOutline: ViewModifier {
    let width: CGFloat
    let height: CGFloat

    func body(content: Content) -> some View {
        content
            .padding(8)
            .frame(width: width, height: height, alignment: .topLeading)
            .overlay { RoundedRectangle(cornerRadius: 4).strokeBorder(.primary.opacity(0.25), lineWidth: 1) }
    }
}

private struct Bar: View {
    var width: CGFloat?
    var isDark = false

    var body: some View {
        Capsule()
            .fill(.primary.opacity(isDark ? 0.6 : 0.25))
            .frame(width: width, height: isDark ? 3 : 2)
    }
}

private struct StripBars: View {
    static let rows = [[2, 1, 1, 1, 2], [1, 1, 2, 1, 2], [1, 2, 1, 1, 2]]

    let slots: [Int]

    var body: some View {
        HStack(spacing: 0) {
            ForEach(Array(slots.enumerated()), id: \.offset) { _, slots in
                VStack(alignment: .leading, spacing: 3) {
                    Bar(width: 6, isDark: true)
                    Bar()
                }
                .padding(3)
                .frame(width: CGFloat(slots) * 13.5)
                .overlay { Rectangle().stroke(.primary.opacity(0.3), lineWidth: 0.5) }
            }
        }
    }
}

private struct TableBars: View {
    private static let feeds: [CGFloat] = [34, 26, 40, 22, 32, 38]

    var body: some View {
        VStack(alignment: .leading, spacing: 3.5) {
            ForEach(Array(Self.feeds.enumerated()), id: \.offset) { _, feeds in
                HStack(spacing: 4) {
                    Bar(width: 7, isDark: true)
                    Bar(width: 8)
                    Bar(width: feeds)
                }
                Rectangle().fill(.primary.opacity(0.15)).frame(height: 0.5)
            }
        }
    }
}
