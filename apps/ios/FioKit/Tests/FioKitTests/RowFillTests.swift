import Testing

@testable import FioKit

struct RowFillTests {
    @Test func addsAPlainBreakerWithTheNextCodeAndTheTappedWidth() {
        let fill = RowFill(panel: panel(rows: 3, [sw("A1", row: 1, slots: 3)]), letter: "A")
        let wide = fill.make(slots: 4, row: 1)
        #expect(wide.code == "A2")
        #expect(wide.slots == 4)
        #expect(wide.type == .breaker)
        #expect(wide.rating.isEmpty)
        #expect(fill.freeSlots(inRow: 1) == 9)
    }

    @Test func fillTheRestUsesEveryFreeSlot() {
        let fill = RowFill(
            panel: panel(rows: 3, [sw("A1", row: 1, slots: 3), sw("A2", row: 1, slots: 2)]), letter: "A")
        #expect(fill.fillRest(row: 1).map(\.code) == ["A3", "A4", "A5", "A6", "A7", "A8", "A9"])
        #expect(fill.fillRest(row: 2).count == 12)
    }

    @Test func widthChangeCannotOverfill() {
        let p = panel(rows: 1, width: 4, [sw("A1", row: 1), sw("A2", row: 1, slots: 2)])
        let fill = RowFill(panel: p, letter: "A")
        #expect(fill.allowedSlots(for: p.switches[1]) == 1...3)
        #expect(fill.freeSlots(inRow: 1) == 1)
    }

    @Test func emptySlotsBetweenSwitchesTakeSpaceInTheRow() {
        var p = panel(rows: 1, width: 6, [sw("A1", row: 1), sw("A2", row: 1, slots: 2)])
        p.switches[1].gap = 2
        let fill = RowFill(panel: p, letter: "A")
        #expect(fill.freeSlots(inRow: 1) == 1)
        #expect(fill.allowedGap(for: p.switches[1]) == 0...3)
        #expect(PanelLayout(p).rows[0].switches.map(\.slot) == [1, 4])
    }
}
