import Foundation
import Testing

@testable import FioKit

private struct SwitchWords: Decodable {
    let id: String
    let position: String
    let feeds: String
    let fromFirst: String
}

private struct SiteWords: Decodable {
    let site: Site
    let switches: [SwitchWords]

    static func load() throws -> [SiteWords] {
        let root = (0..<6).reduce(URL(fileURLWithPath: #filePath)) { url, _ in url.deletingLastPathComponent() }
        let file = root.appendingPathComponent("packages/core/fixtures/wording.json")
        return try JSONDecoder().decode([SiteWords].self, from: Data(contentsOf: file))
    }
}

struct WordingFixtureTests {
    @Test func wordsMatchTheWeb() throws {
        for words in try SiteWords.load() {
            let index = SiteIndex(words.site)
            #expect(words.switches.count == index.switches.count)
            for expected in words.switches {
                let sw = try #require(index.sw(id: expected.id))
                let panel = try #require(index.panel(of: sw))
                let position = Position.sentence(sw, in: panel, panelCount: words.site.panels.count)
                #expect(position == expected.position, "\(expected.id)")
                #expect(Lookup.feeds(sw) == expected.feeds, "\(expected.id)")
                if let first = panel.switches.first(where: { $0.row == 1 }), first.id != sw.id {
                    #expect(Position.nextTo(sw, from: first, in: panel) == expected.fromFirst, "\(expected.id)")
                }
            }
        }
    }
}
