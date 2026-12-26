import Foundation
import Testing

@testable import FioKit

struct LabelSheetTests {
    @Test func stripsFollowRowsAndSplitWhenTooWide() {
        let wide = (1...18).map { sw("A\($0)", row: 1) }
        let sheet = LabelSheet(site: site([panel(rows: 2, width: 18, wide + [sw("A19", .rcd, row: 2)])]))
        #expect(sheet.strips.map(\.row) == [1, 1, 2])
        #expect(sheet.strips.map(\.parts) == [2, 2, 1])
        #expect(sheet.strips[0].cells.count == 15)
        #expect(sheet.strips[2].cells[0].text == "RCD")
        #expect(sheet.strips[2].cells[0].widthMillimetres == 35)
    }

    @Test func cellsUseTheMeasuredWidthAndFillTheRow() {
        var measured = panel(rows: 1, width: 12, (1...8).map { sw("A\($0)", row: 1) })
        measured.slotWidthMm = 18
        let strip = LabelSheet(site: site([measured])).strips[0]
        #expect(strip.cells.map(\.widthMillimetres) == Array(repeating: 18, count: 8) + [72])
        #expect(strip.widthMillimetres == 216)
        #expect(strip.cells.last?.switchId == nil)
    }

    @Test func leavesABlankCellWhereTheRowIsEmpty() {
        var spaced = sw("A2", row: 1)
        spaced.gap = 2
        let strip = LabelSheet(site: site([panel(rows: 1, width: 4, [sw("A1", row: 1), spaced])])).strips[0]
        #expect(strip.cells.map(\.code) == ["A1", "", "A2"])
        #expect(strip.cells.map(\.widthMillimetres) == [17.5, 35, 17.5])
    }

    @Test func saysWhatASwitchFeedsAndFlagsEmptyOnes() {
        let fed = sw("A2", row: 1, things: [thing("Hall")])
        let sheet = LabelSheet(site: site([panel(rows: 1, [fed, sw("A3", row: 1)])]))
        #expect(sheet.unnamedCodes == ["A3"])
        #expect(sheet.strips[0].cells[0].text == "Hall")
    }
}

struct SlotWidthTests {
    @Test func measuresTheFullestRow() {
        let two = [sw("A1", row: 1), sw("A2", row: 2), sw("A3", row: 2)]
        let row = panel(rows: 2, two).rowToMeasure
        #expect(row?.row == 2)
        #expect(row?.slots == 2)
        #expect([row?.first.code, row?.last.code] == ["A2", "A3"])
        #expect(panel(rows: 1, []).rowToMeasure == nil)
        var spaced = two
        spaced[1].gap = 3
        #expect(panel(rows: 2, spaced).rowToMeasure?.slots == 2)
    }

    @Test(arguments: [(210, 17.5), (213, 17.75), (214, 17.833)])
    func turnsARowIntoASlotAndBack(millimetres: Double, slot: Double) throws {
        var full = panel(rows: 1, width: 12, (1...12).map { sw("A\($0)", row: 1) })
        let row = try #require(full.rowToMeasure)
        #expect(row.slotWidth(forRowWidth: millimetres) == slot)
        #expect(row.slotWidth(forRowWidth: 100) == nil)
        full.slotWidthMm = slot
        #expect(full.rowWidth(slots: 12) == millimetres)
    }
}

struct FitTextTests {
    private let box = TextBox(width: 45, height: 21, largest: 8, smallest: 5)

    private func fit(_ text: String) -> FittedText {
        box.fit(text) { Double($0.count) * $1 / 2 }
    }

    @Test func shrinksBeforeItBreaksAWord() {
        #expect(fit("Oven") == FittedText(size: 8, lines: ["Oven"]))
        #expect(fit("Doorbell & smoke detectors") == FittedText(size: 6, lines: ["Doorbell &", "smoke detectors"]))
        #expect(fit("").lines.isEmpty)
    }

    @Test func breaksOnlyWordsThatNeverFit() {
        let lines = fit("Waschmaschinensteckdose").lines
        #expect(lines.count > 1)
        #expect(lines.joined() == "Waschmaschinensteckdose")
    }

    @Test func endsInDotsWhenTheWordsCannotFit() {
        let fitted = fit("Kitchen sockets, dining room and all of the garden lights")
        #expect(fitted.size == 5)
        #expect(fitted.lines.count == 3)
        #expect(fitted.lines.last?.hasSuffix("…") == true)
    }
}

struct LabelLinkTests {
    @Test func printingAgainKeepsTheLinkUntilItIsRevoked() async throws {
        let server = FakeServer([SeedData.home])
        let client = api(server)
        let day = Date(timeIntervalSince1970: 1_798_200_000)
        let first = try await client.labelLink(for: SeedData.homeID, saved: nil, on: day)
        #expect(first.url.absoluteString == "https://fio.test/s/token1")
        #expect(try await client.labelLink(for: SeedData.homeID, saved: first, on: day) == first)
        #expect(await server.linkNames == ["Printed labels 25 Dec 2026"])
        await server.revoke(first.id)
        #expect(try await client.labelLink(for: SeedData.homeID, saved: first, on: day) != first)
    }
}
