import FioKit
import SwiftUI
import UIKit

struct StripPreview: View {
    let strip: LabelStrip
    @State private var width: CGFloat = 0

    private var scale: CGFloat {
        guard width > 0 else { return 2 }
        return max(2.6, min(3.6, width / CGFloat(strip.widthMillimetres)))
    }

    private var scrolls: Bool { CGFloat(strip.widthMillimetres) * scale > width + 1 }

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            if strip.part > 1 {
                Text("Part \(strip.part)").font(.fio(.footnote)).foregroundStyle(.secondary)
            }
            ScrollView(.horizontal, showsIndicators: scrolls) {
                HStack(spacing: 0) {
                    ForEach(strip.cells, id: \.self) { cell in
                        VStack(alignment: .leading, spacing: 1) {
                            Text(cell.code).font(.fio(.caption, .semibold, mono: true))
                            Text(cell.text)
                                .font(.fio(.caption2))
                                .lineLimit(2)
                                .minimumScaleFactor(0.75)
                        }
                        .padding(4)
                        .frame(width: CGFloat(cell.widthMillimetres) * scale, height: 72, alignment: .topLeading)
                        .background(Color.white)
                        .overlay {
                            Rectangle()
                                .strokeBorder(Color.gray, lineWidth: 0.5)
                        }
                        .accessibilityElement(children: .combine)
                    }
                }
                .foregroundStyle(Color.black)
            }
            .scrollDisabled(!scrolls)
            .onGeometryChange(for: CGFloat.self) {
                $0.size.width
            } action: {
                width = $0
            }
            if scrolls {
                Label("Swipe the strip for the rest of the row", systemImage: "arrow.left.and.right")
                    .font(.fio(.footnote))
                    .foregroundStyle(.secondary)
            }
        }
        .padding(.vertical, 4)
    }
}
