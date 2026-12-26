import FioKit
import SwiftUI
import UIKit

struct StripPreview: View {
    let strip: LabelStrip
    @State private var width: CGFloat = 0

    private var scale: CGFloat {
        max(3.6, min(4.5, width / CGFloat(strip.widthMillimetres)))
    }

    private var scrolls: Bool { CGFloat(strip.widthMillimetres) * scale > width + 1 }

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            if strip.part > 1 {
                Text("Part \(strip.part)").font(.fio(.footnote)).foregroundStyle(.secondary)
            }
            ScrollView(.horizontal, showsIndicators: scrolls) {
                HStack(spacing: 0) {
                    ForEach(Array(strip.cells.enumerated()), id: \.offset) { _, cell in
                        CellPreview(cell: cell, scale: scale)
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

private struct CellPreview: View {
    let cell: LabelCell
    let scale: CGFloat

    private var enlargement: CGFloat { scale / LabelsPDF.mm(1) }

    var body: some View {
        let fitted = LabelsPDF.fitted(cell)
        ZStack(alignment: .topLeading) {
            lines(fitted.code, .semibold)
            lines(fitted.text, .regular).padding(.top, LabelsPDF.codeHeight * enlargement)
        }
        .padding(LabelsPDF.cellPadding * enlargement)
        .frame(
            width: CGFloat(cell.widthMillimetres) * scale,
            height: CGFloat(LabelSheet.stripHeightMillimetres) * scale, alignment: .topLeading
        )
        .background(Color.white)
        .overlay { Rectangle().strokeBorder(Color.gray, lineWidth: 0.5) }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel([cell.code, cell.text].filter { !$0.isEmpty }.joined(separator: ", "))
        .accessibilityHidden(cell.code.isEmpty && cell.text.isEmpty)
    }

    private func lines(_ fitted: FittedText, _ weight: FioWeight) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            ForEach(Array(fitted.lines.enumerated()), id: \.offset) { _, line in
                Text(line)
                    .font(Font(LabelsPDF.font(fitted.size * enlargement, weight)))
                    .fixedSize()
                    .frame(height: fitted.size * TextBox.lineHeight * enlargement, alignment: .top)
            }
        }
    }
}
