import Foundation
import Testing

@testable import FioKit

struct LabelEditsTests {
    private func home(_ labels: [String]) -> Site {
        site([
            panel(
                rows: 1,
                labels.enumerated().map { index, label in
                    var new = sw("A\(index + 1)", row: 1)
                    new.label = label
                    return new
                })
        ])
    }

    private func labels(_ site: Site, after edits: LabelEdits) throws -> [String] {
        try site.applying(edits.ops).panels[0].switches.map(\.label)
    }

    @Test func savesOnlyWhatChanged() throws {
        let start = home(["Kitchen", "", "Hall"])
        let switches = start.panels[0].switches
        var edits = LabelEdits(start)
        #expect(edits.ops.isEmpty)
        edits[switches[0]] = " Kitchen "
        edits[switches[1]] = "Oven\nand hob "
        edits[switches[2]] = ""
        #expect(!edits.isChanged(switches[0]))
        #expect(edits.ops.count == 2)
        #expect(try labels(start, after: edits) == ["Kitchen", "Oven and hob", ""])
        edits[switches[1]] = String(repeating: "a", count: 200)
        #expect(try labels(start, after: edits)[1].count == LabelEdits.longestLabel)
    }

    @Test func capitalizesTheFirstLetterAndLeavesTheRest() throws {
        let start = home(["iluminação sala Azul", "W.C's", "água quente", "2nd floor", ""])
        var edits = LabelEdits(start)
        edits.capitalize()
        #expect(edits.ops.count == 2)
        #expect(
            try labels(start, after: edits)
                == ["Iluminação sala Azul", "W.C's", "Água quente", "2nd floor", ""])
    }

    @Test func translatesWhatIsWrittenNowAndLeavesFioWords() async throws {
        let start = home(["Reserva", "sótão", "Reserva", "Nothing found", ""])
        var edits = LabelEdits(start)
        edits[start.panels[0].switches[1]] = "Tomadas sótão"
        #expect(edits.toTranslate == ["Reserva", "Tomadas sótão"])
        let server = FakeServer()
        await server.setTranslations(["Reserva": "Spare", "Tomadas sótão": "Attic sockets", "Nothing found": "No"])
        let api = FioAPI(transport: server, token: { FakeServer.token })
        edits.translate(with: try await api.translate(edits.toTranslate, to: "en"))
        #expect(try labels(start, after: edits) == ["Spare", "Attic sockets", "Spare", "Nothing found", ""])
        await #expect(throws: FioAPIError.server(status: 400, code: nil, message: "Unknown language")) {
            try await api.translate(["Reserva"], to: "xx")
        }
    }

    @Test func offersThePhonesLanguagesFirst() {
        #expect(LabelLanguage.preferred(from: ["en-GB", "pt-PT", "en-US", "ja-JP", "no"]) == ["en", "pt", "nb"])
    }
}
