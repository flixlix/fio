import CoreImage
import CoreImage.CIFilterBuiltins
import FioKit
import UIKit

extension LabelsPDF {
    struct Column {
        var title: String
        var width: CGFloat
    }

    static func drawTable(_ index: SiteIndex, link: URL?, in context: UIGraphicsPDFRendererContext) {
        let margin = mm(14)
        let width = portrait.width - margin * 2
        context.beginPage(withBounds: portrait, pageInfo: [:])
        var y = margin

        let qrSize = mm(36)
        let qrRect = CGRect(x: portrait.width - margin - qrSize, y: y, width: qrSize, height: qrSize)
        let image = link.flatMap { QRCode.image(for: $0.absoluteString) }
        if let image {
            context.cgContext.interpolationQuality = .none
            UIImage(cgImage: image).draw(in: qrRect)
        }
        let headWidth = image == nil ? width : width - qrSize - mm(6)
        text(index.site.name, font(20, .semibold)).draw(in: CGRect(x: margin, y: y, width: headWidth, height: 28))
        y += 30
        if image != nil {
            let scan = text(
                "Something went off? Scan the code to see which switch it is and what it feeds. No app needed.",
                font(10))
            let scanHeight = height(of: scan, width: headWidth)
            scan.draw(in: CGRect(x: margin, y: y, width: headWidth, height: scanHeight))
            y += scanHeight + 6
        }
        let safety = text(
            "Check with a voltage tester before you touch any wires.", font(9), color: .darkGray)
        let safetyHeight = height(of: safety, width: headWidth)
        safety.draw(in: CGRect(x: margin, y: y, width: headWidth, height: safetyHeight))
        y = max(y + safetyHeight, image == nil ? 0 : qrRect.maxY) + mm(8)

        let switchColumns = [
            Column(title: "Switch", width: mm(18)),
            Column(title: "Rating", width: mm(22)),
            Column(title: "Where", width: mm(48)),
            Column(title: "Feeds", width: width - mm(88)),
        ]
        let switchRows = index.switches.map { sw in
            [sw.code, sw.rating, index.location(of: sw), feeds(sw, index: index)]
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

    static func feeds(_ sw: Switch, index: SiteIndex) -> String {
        switch sw.type {
        case .breaker:
            let things = sw.things.map { thing in
                index.roomName(thing.roomId).map { "\($0): \(thing.name)" } ?? thing.name
            }
            return ([sw.label] + things).filter { !$0.isEmpty }.joined(separator: things.isEmpty ? "" : "\n")
        case .rcd:
            return "RCD, cuts \(index.range(of: sw)) together"
        case .main:
            return "Main switch, cuts everything on this panel"
        case .other:
            return sw.label
        }
    }

    static func drawRows(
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

extension SiteIndex {
    fileprivate func range(of rcd: Switch) -> String {
        let codes = breakers(protectedBy: rcd).map(\.code)
        switch codes.count {
        case 0: return "its breakers"
        case 1, 2: return codes.joined(separator: " and ")
        default: return "\(codes.first!)–\(codes.last!)"
        }
    }
}
