import CoreImage
import CoreImage.CIFilterBuiltins
import FioKit
import UIKit

@MainActor
enum LabelsPDF {
    static let landscape = CGRect(x: 0, y: 0, width: 841.89, height: 595.28)
    static let portrait = CGRect(x: 0, y: 0, width: 595.28, height: 841.89)

    static let cellPadding: CGFloat = 3
    static let codeHeight: CGFloat = 12.5

    static func mm(_ value: Double) -> CGFloat { CGFloat(value) * 72 / 25.4 }

    static func font(_ size: CGFloat, _ weight: FioWeight = .regular, mono: Bool = false) -> UIFont {
        UIFont(name: weight.postScriptName(mono: mono), size: size)
            ?? .systemFont(ofSize: size, weight: weight.systemWeight)
    }

    static func make(site: Site, labels: Bool = true, table: Bool = true, link: URL?) -> Data {
        let format = UIGraphicsPDFRendererFormat()
        format.documentInfo = [
            kCGPDFContextTitle as String: "\(site.name) labels",
            kCGPDFContextCreator as String: "fio",
        ]
        let renderer = UIGraphicsPDFRenderer(bounds: portrait, format: format)
        return renderer.pdfData { context in
            if labels { drawStrips(LabelSheet(site: site), in: context) }
            if table || link != nil {
                drawDoorPage(SiteIndex(site), table: table, link: link, in: context)
            }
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

    static func drawStrips(_ sheet: LabelSheet, in context: UIGraphicsPDFRendererContext) {
        guard !sheet.strips.isEmpty else { return }
        let margin = mm(12)
        let width = landscape.width - margin * 2
        context.beginPage(withBounds: landscape, pageInfo: [:])
        var y = margin
        text(sheet.site.name, font(18, .semibold)).draw(in: CGRect(x: margin, y: y, width: width, height: 26))
        y += 26
        text("Cut out each strip and stick it under its row.", font(10))
            .draw(in: CGRect(x: margin, y: y, width: width, height: 16))
        y += 20
        drawRuler(at: CGPoint(x: margin, y: y))
        y += mm(4) + 16

        let stripHeight = mm(LabelSheet.stripHeightMillimetres)
        for strip in sheet.strips {
            if y + 14 + stripHeight > landscape.height - margin {
                context.beginPage(withBounds: landscape, pageInfo: [:])
                y = margin
            }
            let part = strip.parts > 1 ? ", part \(strip.part) of \(strip.parts)" : ""
            text("\(strip.panelName), row \(strip.row)\(part)", font(8), color: .darkGray)
                .draw(in: CGRect(x: margin, y: y, width: width, height: 12))
            y += 14
            drawStrip(strip, at: CGPoint(x: margin, y: y))
            y += stripHeight + 16
        }
    }

    private static func drawStrip(_ strip: LabelStrip, at origin: CGPoint) {
        let height = mm(LabelSheet.stripHeightMillimetres)
        let lines = UIBezierPath(
            rect: CGRect(origin: origin, size: CGSize(width: mm(strip.widthMillimetres), height: height)))
        var x = origin.x
        for cell in strip.cells {
            let width = mm(cell.widthMillimetres)
            if x > origin.x {
                lines.move(to: CGPoint(x: x, y: origin.y))
                lines.addLine(to: CGPoint(x: x, y: origin.y + height))
            }
            drawCell(
                cell,
                in: CGRect(x: x, y: origin.y, width: width, height: height)
                    .insetBy(dx: cellPadding, dy: cellPadding))
            x += width
        }
        lines.lineWidth = 0.5
        UIColor.gray.setStroke()
        lines.stroke()
    }

    static func fitted(_ cell: LabelCell) -> (code: FittedText, text: FittedText) {
        let width = mm(cell.widthMillimetres) - cellPadding * 2
        let height = mm(LabelSheet.stripHeightMillimetres) - cellPadding * 2
        let code = TextBox(width: width, height: codeHeight + 0.5, largest: 11, smallest: 5)
        let label = TextBox(width: width, height: height - codeHeight, largest: 8, smallest: 5)
        return (
            code.fit(cell.code) { Double(text($0, font($1, .semibold)).size().width) },
            label.fit(cell.text) { Double(text($0, font($1)).size().width) }
        )
    }

    private static func drawCell(_ cell: LabelCell, in rect: CGRect) {
        let parts = fitted(cell)
        drawText(parts.code, weight: .semibold, at: rect.origin)
        drawText(parts.text, weight: .regular, at: CGPoint(x: rect.minX, y: rect.minY + codeHeight))
    }

    private static func drawText(_ fitted: FittedText, weight: FioWeight, at origin: CGPoint) {
        for (index, line) in fitted.lines.enumerated() {
            let y = origin.y + CGFloat(Double(index) * fitted.size * TextBox.lineHeight)
            text(line, font(fitted.size, weight)).draw(at: CGPoint(x: origin.x, y: y))
        }
    }

    private static func drawRuler(at origin: CGPoint) {
        let height = mm(4)
        let ruler = UIBezierPath()
        ruler.move(to: CGPoint(x: origin.x, y: origin.y + height / 2))
        ruler.addLine(to: CGPoint(x: origin.x + mm(100), y: origin.y + height / 2))
        for centimetre in 0...10 {
            let x = origin.x + mm(Double(centimetre) * 10)
            let half = centimetre.isMultiple(of: 10) ? height / 2 : height / 4
            ruler.move(to: CGPoint(x: x, y: origin.y + height / 2 - half))
            ruler.addLine(to: CGPoint(x: x, y: origin.y + height / 2 + half))
        }
        ruler.lineWidth = 0.6
        UIColor.black.setStroke()
        ruler.stroke()
        text(
            "This line is 100 mm long. If yours is shorter, print again at 100 %, not “fit to page”.", font(9),
            color: .darkGray
        ).draw(at: CGPoint(x: origin.x + mm(103), y: origin.y))
    }
}
