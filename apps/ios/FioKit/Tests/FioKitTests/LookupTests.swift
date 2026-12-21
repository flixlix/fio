import Foundation
import Testing

@testable import FioKit

struct PositionWordsTests {
    let row = panel(
        rows: 3,
        [
            module("A1", .main, row: 1),
            module("A2", row: 1),
            module("A3", row: 1),
            module("A4", row: 1),
            module("A5", row: 1),
            module("A6", row: 2),
            module("A7", row: 3),
            module("A8", row: 3),
        ])

    @Test func namesTheEndsAndCountsFromTheNearerSide() {
        #expect(Position.words(row.modules[0], in: row) == "top row, far left")
        #expect(Position.words(row.modules[1], in: row) == "top row, 2nd from the left")
        #expect(Position.words(row.modules[3], in: row) == "top row, 2nd from the right")
        #expect(Position.words(row.modules[4], in: row) == "top row, far right")
        #expect(Position.words(row.modules[5], in: row) == "middle row, the only switch")
        #expect(Position.words(row.modules[7], in: row) == "bottom row, far right")
    }

    @Test func singleRowLeavesTheRowOut() {
        let one = panel(rows: 1, [module("A1", row: 1), module("A2", row: 1), module("A3", row: 1)])
        #expect(Position.sentence(one.modules[1], in: one, panelCount: 1) == "2nd from the left.")
        #expect(Position.sentence(one.modules[0], in: one, panelCount: 2) == "Main panel, far left.")
    }

    @Test func nextToCountsStepsInTheSameRow() {
        #expect(Position.nextTo(row.modules[0], from: row.modules[1], in: row) == "right next to it on the left")
        #expect(Position.nextTo(row.modules[0], from: row.modules[3], in: row) == "3 to the left")
        #expect(Position.nextTo(row.modules[6], from: row.modules[1], in: row) == "bottom row, far left")
    }
}

struct LookupTests {
    @Test func feedsUsesTheLabelOrTheNames() {
        var m = module("A1", row: 1, points: [point("Ceiling"), point("Desk"), point("Hall"), point("Porch")])
        #expect(Lookup.feeds(m) == "Ceiling, Desk and 2 more")
        #expect(Lookup.feeds(m, limit: 4) == "Ceiling, Desk, Hall and Porch")
        m.label = "Office"
        #expect(Lookup.feeds(m) == "Office")
    }

    @Test func likelyCauseFindsTheSharedRCD() {
        var a = module("A2", row: 1, points: [point("Lamp")])
        var b = module("A3", row: 1, points: [point("Fridge", .appliance)])
        let c = module("A4", row: 1, points: [point("Oven", .appliance)])
        let rcd = module("A1", .rcd, row: 1)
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
        let wide = (1...18).map { module("A\($0)", row: 1) }
        let sheet = LabelSheet(site: site([panel(rows: 2, width: 18, wide + [module("A19", .rcd, row: 2)])]))
        #expect(sheet.strips.map(\.row) == [1, 1, 2])
        #expect(sheet.strips[0].cells.count == 15)
        #expect(sheet.strips[1].part == 2)
        #expect(sheet.strips[2].cells[0].text == "RCD")
        #expect(sheet.strips[2].cells[0].widthMillimetres == 35)
    }

    @Test func flagsLongAndUnnamedSwitches() {
        var named = module("A1", row: 1)
        named.label = "Kitchen sockets by the window"
        let fed = module("A2", row: 1, points: [point("Hall")])
        let empty = module("A3", row: 1)
        let sheet = LabelSheet(site: site([panel(rows: 1, [named, fed, empty])]))
        #expect(sheet.longCodes == ["A1"])
        #expect(sheet.unnamedCodes == ["A3"])
        #expect(sheet.cells[1].text == "Hall")
    }
}
