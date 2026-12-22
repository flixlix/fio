import Foundation
import Testing

@testable import FioKit

struct PositionWordsTests {
    let row = panel(
        rows: 3,
        [
            sw("A1", .main, row: 1),
            sw("A2", row: 1),
            sw("A3", row: 1),
            sw("A4", row: 1),
            sw("A5", row: 1),
            sw("A6", row: 2),
            sw("A7", row: 3),
            sw("A8", row: 3),
        ])

    @Test func countsFromTheLeftWhileARowHasFreeSlots() {
        #expect(Position.words(row.switches[0], in: row) == "top row, far left")
        #expect(Position.words(row.switches[1], in: row) == "top row, 2nd from the left")
        #expect(Position.words(row.switches[3], in: row) == "top row, 4th from the left")
        #expect(Position.words(row.switches[4], in: row) == "top row, 5th from the left")
        #expect(Position.words(row.switches[5], in: row) == "middle row, the only switch")
        #expect(Position.words(row.switches[7], in: row) == "bottom row, 2nd from the left")
    }

    @Test func countsAFullRowFromTheNearerSide() {
        var full = row
        full.slotsPerRow = row.switches.filter { $0.row == 1 }.reduce(0) { $0 + $1.slots }
        #expect(Position.words(full.switches[1], in: full) == "top row, 2nd from the left")
        #expect(Position.words(full.switches[3], in: full) == "top row, 2nd from the right")
        #expect(Position.words(full.switches[4], in: full) == "top row, far right")
    }

    @Test func singleRowLeavesTheRowOut() {
        let one = panel(rows: 1, [sw("A1", row: 1), sw("A2", row: 1), sw("A3", row: 1)])
        #expect(Position.sentence(one.switches[1], in: one, panelCount: 1) == "2nd from the left.")
        #expect(Position.sentence(one.switches[0], in: one, panelCount: 2) == "Main panel, far left.")
    }

    @Test func nextToCountsStepsInTheSameRow() {
        #expect(Position.nextTo(row.switches[0], from: row.switches[1], in: row) == "right next to it on the left")
        #expect(Position.nextTo(row.switches[0], from: row.switches[3], in: row) == "3 to the left")
        #expect(Position.nextTo(row.switches[6], from: row.switches[1], in: row) == "bottom row, far left")
    }
}

struct LookupTests {
    @Test func feedsUsesTheLabelOrTheNames() {
        var m = sw("A1", row: 1, things: [thing("Ceiling"), thing("Desk"), thing("Hall"), thing("Porch")])
        #expect(Lookup.feeds(m) == "Ceiling, Desk and 2 more")
        #expect(Lookup.feeds(m, limit: 4) == "Ceiling, Desk, Hall and Porch")
        m.label = "Office"
        #expect(Lookup.feeds(m) == "Office")
    }

    @Test func likelyCauseFindsTheSharedRCD() {
        var a = sw("A2", row: 1, things: [thing("Lamp")])
        var b = sw("A3", row: 1, things: [thing("Fridge", .appliance)])
        let c = sw("A4", row: 1, things: [thing("Oven", .appliance)])
        let rcd = sw("A1", .rcd, row: 1)
        a.rcdId = rcd.id
        b.rcdId = rcd.id
        let index = SiteIndex(site([panel(rows: 1, [rcd, a, b, c])]))
        #expect(index.likelyCause(of: [a]) == .one(a))
        #expect(index.likelyCause(of: [a, b, a]) == .shared(rcd: rcd, breakers: [a, b]))
        #expect(index.likelyCause(of: [a, c]) == .several([a, c]))
        #expect(index.likelyCause(of: []) == nil)
    }
}

struct LabelSheetTests {
    @Test func stripsFollowRowsAndSplitWhenTooWide() {
        let wide = (1...18).map { sw("A\($0)", row: 1) }
        let sheet = LabelSheet(site: site([panel(rows: 2, width: 18, wide + [sw("A19", .rcd, row: 2)])]))
        #expect(sheet.strips.map(\.row) == [1, 1, 2])
        #expect(sheet.strips[0].cells.count == 15)
        #expect(sheet.strips[1].part == 2)
        #expect(sheet.strips[2].cells[0].text == "RCD")
        #expect(sheet.strips[2].cells[0].widthMillimetres == 35)
    }

    @Test func flagsLongAndUnnamedSwitches() {
        var named = sw("A1", row: 1)
        named.label = "Kitchen sockets by the window"
        let fed = sw("A2", row: 1, things: [thing("Hall")])
        let empty = sw("A3", row: 1)
        let sheet = LabelSheet(site: site([panel(rows: 1, [named, fed, empty])]))
        #expect(sheet.longCodes == ["A1"])
        #expect(sheet.unnamedCodes == ["A3"])
        #expect(sheet.cells[1].text == "Hall")
    }
}
