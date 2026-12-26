import Foundation
import Testing

@testable import FioKit

private struct ShortNameCase: Decodable {
    let name: String
    let room: String
    let short: String

    static func load() throws -> [ShortNameCase] {
        let root = (0..<6).reduce(URL(fileURLWithPath: #filePath)) { url, _ in url.deletingLastPathComponent() }
        let file = root.appendingPathComponent("packages/core/src/short-name-cases.json")
        return try JSONDecoder().decode([ShortNameCase].self, from: Data(contentsOf: file))
    }
}

struct ShortNameTests {
    @Test func shortNamesMatchTheWeb() throws {
        for expected in try ShortNameCase.load() {
            #expect(ShortName.of(expected.name, in: expected.room) == expected.short, "\(expected.name)")
        }
    }

    @Test func groupsThingsByRoom() {
        let rooms = [Room(id: "nora", name: "Nora Bedroom"), Room(id: "hall", name: "Hall")]
        let site = Site(
            id: "s", name: "Home", updatedAt: "",
            floors: [Floor(id: "f", name: "Ground", rooms: rooms)], panels: [])
        let groups = SiteIndex(site).thingsByRoom([
            Thing(id: "1", roomId: nil, name: "Doorbell", kind: .appliance),
            Thing(id: "2", roomId: "nora", name: "Nora Bedroom Ceiling Light", kind: .light),
            Thing(id: "3", roomId: "hall", name: "Hall lamp", kind: .light),
            Thing(id: "4", roomId: "hall", name: "Lamp hall", kind: .light),
        ])
        #expect(groups.map(\.room) == ["Nora Bedroom", "Hall", nil])
        #expect(groups.map { $0.things.map(\.name) } == [["Ceiling Light"], ["Hall lamp", "Lamp hall"], ["Doorbell"]])
    }
}
