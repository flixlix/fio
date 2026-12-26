import Foundation
import Testing

@testable import FioKit

struct PanelReadingTests {
    private let answer = """
        {"slotsPerRow": 14, "rows": [
          {"left": 0.1, "top": 0.1, "right": 0.9, "bottom": 0.3, "switches": [
            {"slots": 4, "gap": 0, "type": "rcd", "rating": "40A 30mA", "label": "", "unsure": [],
             "left": 0.1, "right": 0.3},
            {"slots": 1, "gap": 2, "type": "breaker", "rating": "B16", "label": "Kitchen", "unsure": ["label"],
             "left": 0.4, "right": 0.45}]},
          {"left": 0.1, "top": 0.4, "right": 0.9, "bottom": 0.6, "switches": [
            {"slots": 1, "gap": 0, "type": "breaker", "rating": "", "label": "", "unsure": ["width"],
             "left": 0.1, "right": 0.15}]}]}
        """

    private func filled() throws -> (site: Site, read: ReadPanel) {
        let reading = try JSONDecoder().decode(PanelReading.self, from: Data(answer.utf8))
        let start = site([panel(rows: 3, [sw("B1", row: 1)])])
        let read = reading.filling(start.panels[0], letter: "B")
        return (try start.applying(read.ops), read)
    }

    @Test func fillsThePanelInOrderWithGapsLabelsAndDoubts() throws {
        let (site, read) = try filled()
        let panel = site.panels[0]
        #expect(panel.rowCount == 2)
        #expect(panel.slotsPerRow == 14)
        #expect(panel.switches.map(\.code) == ["B1", "B2", "B3"])
        #expect(panel.switches.map(\.row) == [1, 1, 2])
        #expect(panel.switches.map(\.gap) == [nil, 2, nil])
        #expect(panel.switches.map(\.label) == ["", "Kitchen", ""])
        #expect(panel.switches.map { read.switches[$0.id]?.doubts } == [[], [.label], [.width]])
    }

    @Test func takingASwitchOutLeavesItsPlaceEmpty() throws {
        var (site, _) = try filled()
        site = try site.applying(site.panels[0].opsToTakeOut(site.panels[0].switches[0]))
        #expect(site.panels[0].switches.map(\.gap) == [6, nil])
        site = try site.applying(site.panels[0].opsToCountCodes(letter: "B"))
        #expect(site.panels[0].switches.map(\.code) == ["B1", "B2"])
    }

    @Test func aMissingSwitchTakesTheEmptySlotsNextToIt() throws {
        let (site, _) = try filled()
        let panel = site.panels[0]
        let new = RowFill(panel: panel, letter: "B").make(row: 1)
        let after = try site.applying(panel.opsToAdd(new, nextTo: panel.switches[0])).panels[0]
        #expect(after.switches.map(\.gap) == [nil, nil, 1, nil])
        #expect(after.switches[1].id == new.id)
        let before = try site.applying(panel.opsToAdd(new, nextTo: panel.switches[1], before: true)).panels[0]
        #expect(before.switches.map(\.gap) == [nil, 1, nil, nil])
        let first = try site.applying(panel.opsToAdd(new, nextTo: panel.switches[0], before: true)).panels[0]
        #expect(first.switches.map(\.row) == [1, 1, 1, 2])
        #expect(first.switches[0].id == new.id)
    }

    @Test(arguments: [(4032, 3024), (3024, 4032), (6000, 900)])
    func shrinksAPhotoJustEnough(width: Int, height: Int) {
        let size = PanelPhoto.fittedSize(width: width, height: height)
        #expect(PanelPhoto.fits(width: size.width, height: size.height))
        #expect(!PanelPhoto.fits(width: size.width + 28, height: size.height + 28))
        #expect(PanelPhoto.fittedSize(width: 900, height: 700) == (900, 700))
    }

    @Test func sendsThePhotosAndSaysWhatTheServerSays() async throws {
        let server = FakeServer()
        let photo = PanelPhoto(width: 2, height: 1, data: Data([1, 2, 3]))
        await server.setReading(200, answer)
        let reading = try await api(server).readPanel([photo])
        #expect(reading.rows.count == 2)
        #expect(await server.photosSent == [["AQID"]])
        await server.setReading(503, #"{"error": "Reading photos isn’t turned on yet."}"#)
        await #expect(
            throws: FioAPIError.server(status: 503, code: nil, message: "Reading photos isn’t turned on yet.")
        ) {
            try await api(server).readPanel([photo])
        }
        await server.setReading(503, "<html></html>")
        await #expect(throws: FioAPIError.offline) { try await api(server).readPanel([photo]) }
    }
}
