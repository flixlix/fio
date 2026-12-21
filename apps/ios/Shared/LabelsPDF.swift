import CoreImage
import CoreImage.CIFilterBuiltins
import FioKit
import UIKit

@MainActor
enum LabelsPDF {
    static let landscape = CGRect(x: 0, y: 0, width: 841.89, height: 595.28)
    static let portrait = CGRect(x: 0, y: 0, width: 595.28, height: 841.89)

    static func mm(_ value: Double) -> CGFloat { CGFloat(value) * 72 / 25.4 }

    static func font(_ size: CGFloat, _ weight: FioWeight = .regular, mono: Bool = false) -> UIFont {
        UIFont(name: weight.postScriptName(mono: mono), size: size)
            ?? .systemFont(ofSize: size, weight: weight.systemWeight)
    }

    static func make(site: Site, link: URL) -> Data {
        let format = UIGraphicsPDFRendererFormat()
        format.documentInfo = [
            kCGPDFContextTitle as String: "\(site.name) labels",
            kCGPDFContextCreator as String: "fio",
        ]
        let renderer = UIGraphicsPDFRenderer(bounds: portrait, format: format)
        return renderer.pdfData { context in
            drawStrips(LabelSheet(site: site), site: site, in: context)
            drawTable(SiteIndex(site), link: link, in: context)
        }
    }

    static func text(
        _ string: String, _ font: UIFont, color: UIColor = .black, lineBreak: NSLineBreakMode = .byWordWrapping
    ) -> NSAttributedString {
        let paragraph = NSMutableParagraphStyle()
        paragraph.lineBreakMode = lineBreak
        return NSAttributedString(
            string: string, attributes: [.font: font, .foregroundColor: color, .paragraphStyle: paragraph])
    }

    static func height(of string: NSAttributedString, width: CGFloat) -> CGFloat {
        ceil(
            string.boundingRect(
                with: CGSize(width: width, height: .greatestFiniteMagnitude),
                options: [.usesLineFragmentOrigin, .usesFontLeading], context: nil
            ).height)
    }

    static func drawStrips(_ sheet: LabelSheet, site: Site, in context: UIGraphicsPDFRendererContext) {
        let margin = mm(12)
        let width = landscape.width - margin * 2
        context.beginPage(withBounds: landscape, pageInfo: [:])
        var y = margin
        let title = text("\(site.name): switch labels", font(16, .semibold))
        title.draw(in: CGRect(x: margin, y: y, width: width, height: 24))
        y += 24
        let note = text(
            "Print at 100 % (no scaling). Cut along the dashed lines and stick each strip under its row. Each box is one slot wide (17.5 mm).",
            font(9), color: .darkGray)
        let noteHeight = height(of: note, width: width)
        note.draw(in: CGRect(x: margin, y: y, width: width, height: noteHeight))
        y += noteHeight + mm(6)

        let stripHeight = mm(LabelSheet.stripHeightMillimetres)
        for strip in sheet.strips {
            let needed = 14 + stripHeight + mm(5)
            if y + needed > landscape.height - margin {
                context.beginPage(withBounds: landscape, pageInfo: [:])
                y = margin
            }
            let part = strip.part > 1 ? " (part \(strip.part))" : ""
            text("\(strip.panelName) · row \(strip.row)\(part)", font(8, .medium), color: .darkGray)
                .draw(in: CGRect(x: margin, y: y, width: width, height: 12))
            y += 14
            var x = margin
            for cell in strip.cells {
                let rect = CGRect(x: x, y: y, width: mm(cell.widthMillimetres), height: stripHeight)
                let path = UIBezierPath(rect: rect)
                path.lineWidth = 0.6
                path.setLineDash([3, 2], count: 2, phase: 0)
                UIColor.gray.setStroke()
                path.stroke()
                let inner = rect.insetBy(dx: mm(1.2), dy: mm(1))
                text(cell.code, font(8, .semibold, mono: true)).draw(
                    in: CGRect(x: inner.minX, y: inner.minY, width: inner.width, height: 11))
                text(cell.text, font(cell.isLong ? 5 : 6.5))
                    .draw(
                        with: CGRect(x: inner.minX, y: inner.minY + 11, width: inner.width, height: inner.height - 11),
                        options: [.usesLineFragmentOrigin, .truncatesLastVisibleLine], context: nil)
                x += rect.width
            }
            y += stripHeight + mm(5)
        }
    }
}
