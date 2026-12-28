import FioKit
import PDFKit
import Testing
import UIKit

@testable import Fio

@MainActor struct LabelsPDFTests {
    private func pdf(link: URL? = URL(string: "https://app.fio.how/s/QKO91G1KfGaeEazrzcOxHG")) -> Data {
        LabelsPDF.make(site: SeedData.home, link: link)
    }

    @Test func leavesOutTheScanTextWithoutALink() throws {
        let document = try #require(PDFDocument(data: pdf(link: nil)))
        #expect(document.string?.contains("Scan the code") == false)
        #expect(PDFDocument(data: pdf())?.string?.contains("Scan the code") == true)
    }

    @Test func printsOnlyThePartsYouPick() throws {
        let link = URL(string: "https://app.fio.how/s/QKO91G1KfGaeEazrzcOxHG")
        let strips = try #require(
            PDFDocument(data: LabelsPDF.make(site: SeedData.home, table: false, link: nil))?.string)
        #expect(strips.contains("Cut out each strip"))
        #expect(!strips.contains("Rating"))
        let table = try #require(
            PDFDocument(data: LabelsPDF.make(site: SeedData.home, labels: false, link: nil))?.string)
        #expect(!table.contains("Cut out each strip"))
        #expect(table.contains("Rating"))
        let code = try #require(
            PDFDocument(data: LabelsPDF.make(site: SeedData.home, labels: false, table: false, link: link)))
        #expect(code.pageCount == 1)
        #expect(code.string?.contains("Scan the code") == true)
        #expect(code.string?.contains("Rating") == false)
    }

    @Test(arguments: [CGSize(width: 595.28, height: 841.89), CGSize(width: 612, height: 792)])
    func printsAtActualSizeOnAnyPaper(paper: CGSize) throws {
        let source = try #require(PDFDocument(data: pdf())?.page(at: 0))
        let printed = try #require(printed(on: paper).page(at: 0))
        let before = try span(of: source)
        let after = try span(of: printed)
        #expect(abs(before - after) < 0.5)
    }

    @Test func keepsTheWordsOfALabelWhole() {
        let cells = LabelSheet(site: SeedData.home).strips.flatMap(\.cells)
        #expect(!cells.isEmpty)
        for cell in cells {
            let lines = LabelsPDF.fitted(cell).text.lines
            #expect(lines.joined(separator: " ") == cell.text)
        }
    }

    private func span(of page: PDFPage) throws -> CGFloat {
        let text = try #require(page.string)
        let first = (text as NSString).range(of: "Q1")
        let last = (text as NSString).range(of: "F4")
        let from = page.characterBounds(at: first.location)
        let to = page.characterBounds(at: last.location)
        return hypot(from.midX - to.midX, from.midY - to.midY)
    }

    private func printed(on paper: CGSize) throws -> PDFDocument {
        let renderer = try #require(ActualSizePrinter(pdf: pdf()))
        let bounds = CGRect(origin: .zero, size: paper)
        renderer.setValue(bounds, forKey: "paperRect")
        renderer.setValue(bounds.insetBy(dx: 18, dy: 18), forKey: "printableRect")
        let data = UIGraphicsPDFRenderer(bounds: bounds).pdfData { context in
            renderer.prepare(forDrawingPages: NSRange(location: 0, length: 1))
            context.beginPage()
            renderer.drawPage(at: 0, in: renderer.printableRect)
        }
        return try #require(PDFDocument(data: data))
    }
}
