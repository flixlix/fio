import Foundation

public struct OneThingPlace: Hashable, Sendable {
    public var rowCount: Int
    public var row: Int
    public var nth: Int

    public init(rowCount: Int = 1, row: Int = 1, nth: Int = 1) {
        self.rowCount = rowCount
        self.row = row
        self.nth = nth
    }
}

extension Panel {
    public static func upTo(_ place: OneThingPlace, with thing: Thing) -> Panel {
        let letter = Codes.panelLetter(at: 0)
        let empty = Panel(
            id: FioID.make("panel"), name: "Main panel", roomId: nil, rowCount: place.rowCount,
            slotsPerRow: max(12, place.nth + 1), switches: [])
        let fill = RowFill(panel: empty, letter: letter)
        var panel = empty
        panel.switches = (1...max(1, place.nth)).map {
            fill.make(.breaker, row: place.row, code: "\(letter)\($0)")
        }
        panel.switches[panel.switches.count - 1].things = [thing]
        return panel
    }
}
