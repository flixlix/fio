import SwiftUI

struct PrintPreview: View {
    let labels: Bool
    let table: Bool
    let code: Bool

    private static let long: CGFloat = 148
    private static let short: CGFloat = 105

    var body: some View {
        HStack(spacing: 20) {
            SheetPreview(isUsed: labels) {
                VStack(alignment: .leading, spacing: 9) {
                    Bar(width: 40, isDark: true)
                    ForEach(StripBars.rows, id: \.self) { StripBars(slots: $0) }
                }
                .opacity(labels ? 1 : 0)
            }
            .frame(width: Self.long, height: Self.short)
            SheetPreview(isUsed: table || code) {
                VStack(alignment: .leading, spacing: 9) {
                    HStack(alignment: .top) {
                        VStack(alignment: .leading, spacing: 5) {
                            Bar(width: 30, isDark: true)
                            Bar(width: 38)
                            Bar(width: 26)
                        }
                        .opacity(table || code ? 1 : 0)
                        Spacer(minLength: 0)
                        Image(systemName: "qrcode")
                            .font(.system(size: 28))
                            .foregroundStyle(.primary.opacity(0.7))
                            .opacity(code ? 1 : 0)
                    }
                    TableBars().opacity(table ? 1 : 0)
                }
            }
            .frame(width: Self.short, height: Self.long)
        }
        .frame(maxWidth: .infinity)
        .animation(.easeOut(duration: 0.15), value: [labels, table, code])
        .accessibilityHidden(true)
    }
}

private struct SheetPreview<Content: View>: View {
    let isUsed: Bool
    @ViewBuilder let content: Content

    var body: some View {
        let shape = RoundedRectangle(cornerRadius: 4)
        content
            .padding(10)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            .background(isUsed ? Color(.secondarySystemGroupedBackground) : .clear, in: shape)
            .overlay {
                shape.strokeBorder(.primary.opacity(0.2), style: StrokeStyle(lineWidth: 1, dash: isUsed ? [] : [4, 4]))
            }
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
    static let rows = [[2, 1, 1, 1, 2, 1, 1], [1, 1, 2, 1, 1, 1, 2], [1, 2, 1, 1, 1, 1, 2]]

    let slots: [Int]

    var body: some View {
        HStack(spacing: 0) {
            ForEach(Array(slots.enumerated()), id: \.offset) { _, slots in
                VStack(alignment: .leading, spacing: 3) {
                    Bar(width: 6, isDark: true)
                    Bar()
                }
                .padding(3)
                .frame(width: CGFloat(slots) * 14)
                .overlay { Rectangle().stroke(.primary.opacity(0.3), lineWidth: 0.5) }
            }
        }
    }
}

private struct TableBars: View {
    private static let feeds: [CGFloat] = [44, 32, 54, 28, 40, 50]

    var body: some View {
        VStack(alignment: .leading, spacing: 5) {
            ForEach(Array(Self.feeds.enumerated()), id: \.offset) { _, feeds in
                HStack(spacing: 6) {
                    Bar(width: 8, isDark: true)
                    Bar(width: 10)
                    Bar(width: feeds)
                }
                Rectangle().fill(.primary.opacity(0.15)).frame(height: 0.5)
            }
        }
    }
}
