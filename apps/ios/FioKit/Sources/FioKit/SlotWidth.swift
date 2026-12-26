import Foundation

public struct MeasuredRow: Hashable, Sendable {
    public var row: Int
    public var slots: Int
    public var first: Switch
    public var last: Switch

    public func slotWidth(forRowWidth millimetres: Double) -> Double? {
        let width = (millimetres / Double(slots) * 1000).rounded() / 1000
        return Panel.slotWidths.contains(width) ? width : nil
    }
}

extension Panel {
    public static let usualSlotWidth = 17.5
    static let slotWidths = 12.0...30.0

    public var slotWidth: Double { slotWidthMm ?? Panel.usualSlotWidth }

    public var rowToMeasure: MeasuredRow? {
        var widest: MeasuredRow?
        for row in PanelLayout(self).rows {
            guard let first = row.switches.first, let last = row.switches.last else { continue }
            let slots = row.usedSlots + 1 - first.slot
            guard slots > widest?.slots ?? 0 else { continue }
            widest = MeasuredRow(row: row.number, slots: slots, first: first.sw, last: last.sw)
        }
        return widest
    }

    public func rowWidth(slots: Int) -> Double {
        (slotWidth * Double(slots) * 10).rounded() / 10
    }
}
