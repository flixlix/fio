import PDFKit
import UIKit

final class ActualSizePrinter: UIPrintPageRenderer {
    private let document: PDFDocument

    init?(pdf: Data) {
        guard let document = PDFDocument(data: pdf) else { return nil }
        self.document = document
        super.init()
    }

    override var numberOfPages: Int { document.pageCount }

    override func drawPage(at pageIndex: Int, in printableRect: CGRect) {
        guard let page = document.page(at: pageIndex), let context = UIGraphicsGetCurrentContext() else { return }
        let size = page.bounds(for: .mediaBox).size
        let isTurned = (size.width > size.height) != (paperRect.width > paperRect.height)
        context.saveGState()
        context.translateBy(x: paperRect.midX, y: paperRect.midY)
        if isTurned { context.rotate(by: .pi / 2) }
        context.scaleBy(x: 1, y: -1)
        context.translateBy(x: -size.width / 2, y: -size.height / 2)
        page.draw(with: .mediaBox, to: context)
        context.restoreGState()
    }
}
