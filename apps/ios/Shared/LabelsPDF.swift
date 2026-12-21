import CoreImage
import CoreImage.CIFilterBuiltins
import FioKit
import UIKit

enum QRCode {
    static func image(for text: String, scale: CGFloat = 10) -> CGImage? {
        let filter = CIFilter.qrCodeGenerator()
        filter.message = Data(text.utf8)
        filter.correctionLevel = "M"
        guard let output = filter.outputImage else { return nil }
        let scaled = output.transformed(by: CGAffineTransform(scaleX: scale, y: scale))
        return CIContext().createCGImage(scaled, from: scaled.extent)
    }
}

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

    private static func text(
        _ string: String, _ font: UIFont, color: UIColor = .black, lineBreak: NSLineBreakMode = .byWordWrapping
    ) -> NSAttributedString {
        let paragraph = NSMutableParagraphStyle()
        paragraph.lineBreakMode = lineBreak
        return NSAttributedString(
            string: string, attributes: [.font: font, .foregroundColor: color, .paragraphStyle: paragraph])
    }

    private static func height(of string: NSAttributedString, width: CGFloat) -> CGFloat {
        ceil(
            string.boundingRect(
                with: CGSize(width: width, height: .greatestFiniteMagnitude),
                options: [.usesLineFragmentOrigin, .usesFontLeading], context: nil
            ).height)
    }

    private static func drawStrips(_ sheet: LabelSheet, site: Site, in context: UIGraphicsPDFRendererContext) {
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

    private struct Column {
        var title: String
        var width: CGFloat
    }

    private static func drawTable(_ index: SiteIndex, link: URL, in context: UIGraphicsPDFRendererContext) {
        let margin = mm(14)
        let width = portrait.width - margin * 2
        context.beginPage(withBounds: portrait, pageInfo: [:])
        var y = margin

        let qrSize = mm(36)
        let qrRect = CGRect(x: portrait.width - margin - qrSize, y: y, width: qrSize, height: qrSize)
        if let image = QRCode.image(for: link.absoluteString) {
            context.cgContext.interpolationQuality = .none
            UIImage(cgImage: image).draw(in: qrRect)
        }
        let headWidth = width - qrSize - mm(6)
        text(index.site.name, font(20, .semibold)).draw(in: CGRect(x: margin, y: y, width: headWidth, height: 28))
        y += 30
        let scan = text(
            "Something went off? Scan the code to see which switch it is and what it feeds. No app needed.", font(10))
        let scanHeight = height(of: scan, width: headWidth)
        scan.draw(in: CGRect(x: margin, y: y, width: headWidth, height: scanHeight))
        y += scanHeight + 6
        let safety = text(
            "Always check a circuit is dead with a voltage tester before touching wires.", font(9), color: .darkGray)
        let safetyHeight = height(of: safety, width: headWidth)
        safety.draw(in: CGRect(x: margin, y: y, width: headWidth, height: safetyHeight))
        y = max(y + safetyHeight, qrRect.maxY) + mm(8)

        let switchColumns = [
            Column(title: "Switch", width: mm(18)),
            Column(title: "Rating", width: mm(22)),
            Column(title: "Where", width: mm(48)),
            Column(title: "Feeds", width: width - mm(88)),
        ]
        let switchRows = index.modules.map { module in
            [module.code, module.rating, index.location(of: module), feeds(module, index: index)]
        }
        y = drawRows(switchRows, columns: switchColumns, from: y, margin: margin, in: context)

        let ports = index.allPorts.filter { $0.port.roomId != nil || !$0.port.jack.isEmpty || !$0.port.device.isEmpty }
        guard !ports.isEmpty else { return }
        y += mm(8)
        let portColumns = [
            Column(title: "Port", width: mm(18)),
            Column(title: "PoE", width: mm(16)),
            Column(title: "Room and jack", width: mm(70)),
            Column(title: "Device", width: width - mm(104)),
        ]
        let portRows = ports.map { item in
            [
                index.site.cabinets.count > 1
                    ? index.portLabel(item.port.n, cabinetID: item.cabinetID) : "\(item.port.n)",
                item.port.poe ? "PoE" : "",
                [index.roomName(item.port.roomId), item.port.jack].compactMap { $0 }.filter { !$0.isEmpty }.joined(
                    separator: ", "),
                item.port.device,
            ]
        }
        _ = drawRows(portRows, columns: portColumns, from: y, margin: margin, in: context)
    }

    private static func feeds(_ module: Module, index: SiteIndex) -> String {
        switch module.type {
        case .breaker:
            let points = module.points.map { point in
                index.roomName(point.roomId).map { "\($0): \(point.name)" } ?? point.name
            }
            return ([module.label] + points).filter { !$0.isEmpty }.joined(separator: points.isEmpty ? "" : "\n")
        case .rcd:
            return "RCD, cuts \(index.range(of: module)) together"
        case .main:
            return "Main switch, cuts everything on this panel"
        case .other:
            return module.label
        }
    }

    private static func drawRows(
        _ rows: [[String]], columns: [Column], from start: CGFloat, margin: CGFloat,
        in context: UIGraphicsPDFRendererContext
    ) -> CGFloat {
        let padding: CGFloat = 4
        let bodyFont = font(9)
        let codeFont = font(9, .semibold, mono: true)
        let width = columns.reduce(0) { $0 + $1.width }
        var y = start

        func header() {
            var x = margin
            for column in columns {
                text(column.title, font(8, .semibold), color: .darkGray).draw(
                    in: CGRect(x: x + padding, y: y, width: column.width - padding * 2, height: 12))
                x += column.width
            }
            y += 14
            let line = UIBezierPath()
            line.move(to: CGPoint(x: margin, y: y))
            line.addLine(to: CGPoint(x: margin + width, y: y))
            line.lineWidth = 0.8
            UIColor.black.setStroke()
            line.stroke()
            y += 2
        }

        header()
        for row in rows {
            let cells = row.enumerated().map { offset, value in text(value, offset == 0 ? codeFont : bodyFont) }
            let rowHeight =
                zip(cells, columns).map { height(of: $0, width: $1.width - padding * 2) }.max().map { $0 + padding * 2 }
                ?? 16
            if y + rowHeight > portrait.height - margin {
                context.beginPage(withBounds: portrait, pageInfo: [:])
                y = margin
                header()
            }
            var x = margin
            for (cell, column) in zip(cells, columns) {
                cell.draw(
                    in: CGRect(
                        x: x + padding, y: y + padding, width: column.width - padding * 2,
                        height: rowHeight - padding * 2))
                x += column.width
            }
            y += rowHeight
            let line = UIBezierPath()
            line.move(to: CGPoint(x: margin, y: y))
            line.addLine(to: CGPoint(x: margin + width, y: y))
            line.lineWidth = 0.3
            UIColor.lightGray.setStroke()
            line.stroke()
        }
        return y
    }
}
