import FioKit
import Foundation
import Testing
import UIKit

@testable import Fio

@MainActor struct PhotoCheckTests {
    private let reading: PanelReading

    init() throws {
        let json = """
            {"slotsPerRow": 12, "rows": [{"left": 0, "top": 0, "right": 1, "bottom": 1, "switches": [
              {"slots": 1, "gap": 2, "type": "breaker", "rating": "B16", "label": "Oven", "unsure": ["label"],
               "left": 0.1, "right": 0.2}
            ]}]}
            """
        reading = try JSONDecoder().decode(PanelReading.self, from: Data(json.utf8))
    }

    private func setUp() async throws -> (editor: SiteEditor, repository: InMemorySiteRepository, before: Site) {
        let repository = InMemorySiteRepository([SeedData.gardenHouse])
        let model = AppModel(repository: repository, defaults: UserDefaults(suiteName: UUID().uuidString)!)
        await model.start()
        return (SiteEditor(model: model, site: SeedData.gardenHouse, isDraft: false), repository, SeedData.gardenHouse)
    }

    @Test func savesNothingUntilTheReadingIsKept() async throws {
        let (editor, repository, before) = try await setUp()
        let panelID = before.panels[0].id
        #expect(editor.fill(panelID: panelID, from: reading, photo: UIImage()))
        let sw = try #require(editor.site.panels[0].switches.first)
        #expect(editor.check?.doubts(on: sw) == [.label])
        editor.settle(sw, [.label])
        #expect(editor.check?.doubts(on: sw) == [])
        try await Task.sleep(for: .milliseconds(200))
        #expect(try await repository.get(before.id) == before)
        editor.keepCheck()
        try await Task.sleep(for: .milliseconds(200))
        let saved = try await repository.get(before.id)
        #expect(saved?.panels[0].switches.map(\.label) == ["Oven"])
        #expect(saved?.panels[0].switches.map(\.gap) == [2])
    }

    @Test func droppingTheReadingBringsThePanelBack() async throws {
        let (editor, _, before) = try await setUp()
        #expect(editor.fill(panelID: before.panels[0].id, from: reading, photo: UIImage()))
        #expect(editor.site != before)
        editor.dropCheck()
        #expect(editor.site == before)
        #expect(editor.check == nil)
    }

    @Test func keepingLeavesThePhotoStepsBehind() {
        let navigator = FlowNavigator()
        navigator.path = [.size(panelID: "p"), .photo(panelID: "p"), .checkRow(panelID: "p", row: 1)]
        navigator.leavePhoto(to: .rooms)
        #expect(navigator.path == [.size(panelID: "p"), .rooms])
    }
}
