import FioKit
import Foundation
import Testing

@testable import Fio

@MainActor struct PanelRemovalTests {
    @Test func deletingAPanelClosesThePagesOfItsSwitches() async throws {
        let m = AppModel(
            repository: InMemorySiteRepository.sample, defaults: UserDefaults(suiteName: UUID().uuidString)!)
        await m.start()
        let panel = try #require(m.index?.site.panels.first)
        let sw = try #require(panel.switches.first)
        m.findPath = [.room("room_kitchen"), .answer(switchID: sw.id, thingIDs: [])]
        m.panelPath = [.sw(sw.id)]
        #expect(await m.remove(panel))
        #expect(m.index?.site.panel(id: panel.id) == nil)
        #expect(m.findPath == [.room("room_kitchen")])
        #expect(m.panelPath.isEmpty)
    }
}
