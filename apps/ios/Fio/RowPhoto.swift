import FioKit
import SwiftUI

struct RowPhoto: View {
    let photo: UIImage
    let row: PanelReading.Row
    let selected: ReadSwitch?

    @State private var width: CGFloat = 0
    private let height: CGFloat = 130
    private let tallest: CGFloat = 150
    private let margin = 0.25

    private var area: CGRect {
        let extra = (row.bottom - row.top) * margin
        let top = max(0, row.top - extra)
        let bottom = min(1, row.bottom + extra)
        let left = max(0, row.left - extra / 2)
        let right = min(1, row.right + extra / 2)
        return CGRect(x: left, y: top, width: max(0.01, right - left), height: max(0.01, bottom - top))
    }

    private var crop: UIImage? {
        let pixels = CGRect(
            x: area.minX * photo.size.width, y: area.minY * photo.size.height,
            width: area.width * photo.size.width, height: area.height * photo.size.height)
        return photo.cgImage?.cropping(to: pixels).map { UIImage(cgImage: $0) }
    }

    var body: some View {
        if let crop {
            let scale = min(tallest / crop.size.height, max(height / crop.size.height, width / crop.size.width))
            let shown = CGSize(width: crop.size.width * scale, height: crop.size.height * scale)
            ScrollViewReader { proxy in
                ScrollView(.horizontal, showsIndicators: false) {
                    Image(uiImage: crop)
                        .resizable()
                        .frame(width: shown.width, height: shown.height)
                        .overlay(alignment: .topLeading) { marker(in: shown) }
                }
                .onAppear { reveal(proxy) }
                .onChange(of: selected) { withAnimation(.snappy) { reveal(proxy) } }
                .onChange(of: width) { reveal(proxy) }
            }
            .frame(maxWidth: width > 0 ? min(width, shown.width) : .infinity)
            .frame(height: shown.height)
            .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
            .frame(maxWidth: .infinity)
            .onGeometryChange(for: CGFloat.self) {
                $0.size.width
            } action: {
                width = $0
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel("Your photo of this row")
        }
    }

    @ViewBuilder
    private func marker(in shown: CGSize) -> some View {
        if let selected {
            let left = (selected.left - area.minX) / area.width * shown.width
            let right = (selected.right - area.minX) / area.width * shown.width
            HStack(spacing: 0) {
                Color.clear.frame(width: max(0, left), height: 1)
                RoundedRectangle(cornerRadius: 6, style: .continuous)
                    .strokeBorder(Color.fioAccent, lineWidth: 3)
                    .frame(width: max(8, right - left), height: shown.height)
                    .id("selected")
            }
        }
    }

    private func reveal(_ proxy: ScrollViewProxy) {
        guard selected != nil else { return }
        proxy.scrollTo("selected", anchor: .center)
    }
}
