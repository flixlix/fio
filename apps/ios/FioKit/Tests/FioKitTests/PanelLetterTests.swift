import Testing

@testable import FioKit

struct PanelLetterTests {
    private let top = panel("panel_top", rows: 1, [sw("A1", row: 1), sw("Q1", .main, row: 1), sw("A3", row: 1)])

    @Test func readsTheLetterMostCodesStartWith() {
        #expect(top.letterOnCodes == "A")
        #expect(panel(rows: 1, []).letterOnCodes == nil)
    }

    @Test func aNewPanelGetsTheFirstLetterNoOtherPanelUses() {
        let garage = panel("panel_garage", rows: 1, [])
        #expect(site([top, garage]).letter(ofPanel: "panel_garage") == "B")
        let b = panel("panel_b", rows: 1, [sw("B1", row: 1)])
        #expect(site([b, garage]).letter(ofPanel: "panel_garage") == "A")
        #expect(site([b]).letter(ofPanel: nil) == "A")
    }

    @Test func offersItsOwnLetterAndTheFreeOnes() {
        let b = panel("panel_b", rows: 1, [sw("B1", row: 1)])
        let choices = site([top, b]).letterChoices(forPanel: "panel_top")
        #expect(choices.prefix(3) == ["A", "C", "D"])
        #expect(!choices.contains("Q"))
    }

    @Test func changesEveryCodeWithTheLetterAndKeepsTheNumbers() throws {
        let changed = try site([top]).applying(top.opsToUse(letter: "B"))
        #expect(changed.panels[0].switches.map(\.code) == ["B1", "Q1", "B3"])
        #expect(top.opsToUse(letter: "A").isEmpty)
    }
}
