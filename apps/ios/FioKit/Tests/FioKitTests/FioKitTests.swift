import Foundation
import Testing
@testable import FioKit

struct SeedDataTests {
    let index = SiteIndex(SeedData.home)

    @Test func seedHasRealisticSize() {
        #expect(SeedData.home.modules.count >= 18)
        #expect(index.rcds.count == 2)
        #expect(SeedData.home.ports.count == 14)
        #expect(SeedData.home.site.floors.count >= 3)
    }

    @Test func everyRCDReferenceResolves() {
        for module in SeedData.home.modules {
            if let rcd = module.rcd {
                #expect(index.module(id: rcd)?.type == .rcd, "\(module.code) points at \(rcd)")
            }
        }
    }

    @Test func everyPointRoomIsOnAFloor() {
        let rooms = Set(SeedData.home.site.floors.flatMap(\.rooms))
        for module in SeedData.home.modules {
            for point in module.points {
                #expect(rooms.contains(point.room), "\(point.room) is not on any floor")
            }
        }
        for port in SeedData.home.ports {
            #expect(rooms.contains(port.room), "\(port.room) is not on any floor")
        }
        #expect(!index.floors.contains { $0.name == SiteIndex.otherRoomsFloor })
    }

    @Test func modulesFitTheRows() {
        for row in index.rows {
            let width = row.modules.reduce(0) { $0 + $1.module.units }
            #expect(width <= index.columns)
        }
    }

    @Test func roundTripsThroughJSON() throws {
        let data = try JSONEncoder().encode(SeedData.home)
        let decoded = try JSONDecoder().decode(SiteSnapshot.self, from: data)
        #expect(decoded == SeedData.home)
    }

    @Test func decodesPrototypeJSON() throws {
        let json = """
        {"site":{"name":"Home","portCount":24,"floors":[{"name":"Ground floor","rooms":["Kitchen"]}]},
         "modules":[{"id":"a","code":"FI1","type":"rcd","rating":"40 A 30 mA","label":"","row":1,"pos":0,"units":4,"rcd":null,"points":[]},
                    {"id":"b","code":"F1","type":"breaker","rating":"B16","label":"Kitchen","row":1,"pos":1,"units":1,"rcd":"a",
                     "points":[{"room":"Kitchen","name":"Sockets","kind":"socket"}]}],
         "ports":[{"n":3,"room":"Kitchen","jack":"Worktop","device":"","poe":false}]}
        """
        let snapshot = try JSONDecoder().decode(SiteSnapshot.self, from: Data(json.utf8))
        let index = SiteIndex(snapshot)
        #expect(index.rcd(protecting: index.module(id: "b")!)?.code == "FI1")
        #expect(index.port(3)?.jack == "Worktop")
    }
}

struct SiteIndexTests {
    let index = SiteIndex(SeedData.home)

    @Test func rowsAreOrderedWithSlots() {
        #expect(index.rows.map(\.number) == [1, 2, 3])
        let row2 = index.rows[1]
        #expect(row2.modules.first?.module.code == "FI1")
        #expect(row2.modules.first?.slot == 1)
        #expect(row2.modules[1].module.code == "F1")
        #expect(row2.modules[1].slot == 5)
    }

    @Test func locationNamesRowAndSlot() {
        let f1 = index.module(key: "f1")!
        #expect(index.location(of: f1) == "Row 2, slot 5")
    }

    @Test func rcdProtectsItsBreakers() {
        let fi1 = index.module(key: "fi1")!
        let codes = index.breakers(protectedBy: fi1).map(\.code)
        #expect(codes.contains("F1"))
        #expect(codes.contains("F15"))
        #expect(!codes.contains("F8"))
    }

    @Test func breakerWithoutRCD() {
        #expect(index.rcd(protecting: index.module(key: "f17")!) == nil)
    }

    @Test func roomContentsGroupByBreakerAndPorts() {
        let kitchen = index.contents(of: "Kitchen")
        #expect(kitchen.floor == "Ground floor")
        #expect(kitchen.circuits.map(\.module.code) == ["F15", "F1", "F2", "F3", "F7"])
        #expect(kitchen.ports.map(\.n) == [12])
    }

    @Test func unknownRoomsGoToOtherRooms() {
        var snapshot = SeedData.gardenHouse
        snapshot.ports.append(Port(n: 2, room: "Attic", jack: "Wall", device: "", poe: false))
        let index = SiteIndex(snapshot)
        #expect(index.floors.last?.name == SiteIndex.otherRoomsFloor)
        #expect(index.floors.last?.rooms == ["Attic"])
    }

    @Test func targetsResolveFromKeys() {
        guard case .module(let module) = index.target(forKey: "F7") else { Issue.record("F7 not found"); return }
        #expect(module.label == "Oven")
        guard case .port(let n, let port) = index.target(forKey: "p8") else { Issue.record("p8 not found"); return }
        #expect(n == 8)
        #expect(port?.poe == true)
        guard case .port(20, nil) = index.target(forKey: "p20") else { Issue.record("spare port not found"); return }
        #expect(index.target(forKey: "p25") == nil)
        #expect(index.target(forKey: "x9") == nil)
    }

    @Test func moduleCodeThatLooksLikeAPortGetsItsOwnKey() {
        var snapshot = SeedData.gardenHouse
        snapshot.modules.append(Module(id: "pv", code: "P1", type: .other, rating: "", label: "PV meter", row: 1, pos: 9, units: 2, rcd: nil, points: []))
        let index = SiteIndex(snapshot)
        let module = index.module(id: "pv")!
        #expect(index.key(for: module) == "m-pv")
        guard case .port(1, _) = index.target(forKey: "p1") else { Issue.record("p1 should stay a port"); return }
    }
}

struct SearchTests {
    let index = SiteIndex(SeedData.home)

    @Test func emptyQueryHasNoResults() {
        #expect(index.search("  ").isEmpty)
    }

    @Test func findsBreakerForALight() {
        let results = index.search("bathroom mirror light")
        #expect(results.first?.feed == .module("f9"))
        #expect(results.first?.matches.map(\.name) == ["Mirror light"])
    }

    @Test func groupsMatchesByBreaker() {
        let results = index.search("kitchen socket")
        #expect(results.map(\.feed) == [.module("f1")])
        #expect(results.first?.matches.map(\.name) == ["Worktop sockets left", "Worktop sockets right", "Coffee machine"])
    }

    @Test func ignoresCaseAndDiacritics() {
        #expect(index.search("KÏTCHEN Oven").first?.feed == .module("f7"))
    }

    @Test func codeTokensMatchWholeWords() {
        let results = index.search("F1")
        #expect(results.first?.feed == .module("f1"))
        #expect(results.first?.isDirect == true)
        #expect(!results.contains { $0.feed == .module("f15") })
    }

    @Test func directHitOnRCD() {
        let results = index.search("FI2")
        #expect(results.first?.feed == .module("fi2"))
        #expect(results.first?.isDirect == true)
    }

    @Test func findsPortsByDevice() {
        let results = index.search("doorbell")
        #expect(results.contains { $0.feed == .port(10) })
        #expect(results.contains { $0.feed == .module("f17") })
    }

    @Test func findsPoEPorts() {
        let feeds = index.search("poe").map(\.feed)
        #expect(feeds == [.port(8), .port(9), .port(10), .port(11), .port(14)])
    }

    @Test func noMatch() {
        #expect(index.search("sauna").isEmpty)
    }
}

struct AnswerTests {
    let index = SiteIndex(SeedData.home)

    @Test func whichBreakerIsTheKitchenLight() {
        let answers = index.answer(question: "Which breaker is the kitchen light?")
        #expect(answers.first?.breaker.code == "F2")
        #expect(answers.first?.rcd?.code == "FI1")
        #expect(answers.first?.matches.contains { $0.name == "Ceiling light" } == true)
    }

    @Test func fallsBackToBestPartialMatch() {
        let answers = index.answer(question: "what do I switch off for the dishwasher pump")
        #expect(answers.map(\.breaker.code) == ["F3"])
    }

    @Test func nothingForStopWordsOnly() {
        #expect(index.answer(question: "which breaker is it?").isEmpty)
    }
}

struct DeepLinkTests {
    @Test func parsesCustomScheme() {
        #expect(DeepLink.parse("fio://site/sonnenweg-12") == DeepLink(site: "sonnenweg-12"))
        #expect(DeepLink.parse("fio://site/sonnenweg-12/F7") == DeepLink(site: "sonnenweg-12", key: "f7"))
    }

    @Test func parsesUniversalLinks() {
        #expect(DeepLink.parse("https://fio.app/s/sonnenweg-12") == DeepLink(site: "sonnenweg-12"))
        #expect(DeepLink.parse("https://www.fio.app/s/sonnenweg-12/p8") == DeepLink(site: "sonnenweg-12", key: "p8"))
        #expect(DeepLink.parse("https://fio.app/s/sonnenweg-12#fi1") == DeepLink(site: "sonnenweg-12", key: "fi1"))
    }

    @Test func rejectsForeignLinks() {
        #expect(DeepLink.parse("https://example.com/s/sonnenweg-12") == nil)
        #expect(DeepLink.parse("https://fio.app/about") == nil)
        #expect(DeepLink.parse("mailto:someone@fio.app") == nil)
        #expect(DeepLink.parse("not a url") == nil)
    }

    @Test func roundTrips() {
        let link = DeepLink(site: "garden-house", key: "f2")
        #expect(DeepLink.parse(link.universalURL) == link)
        #expect(DeepLink.parse(link.appURL) == link)
        #expect(link.universalURL.absoluteString == "https://fio.app/s/garden-house/f2")
        #expect(link.appURL.absoluteString == "fio://site/garden-house/f2")
    }
}

struct LabelParserTests {
    @Test func parsesBreakerLabel() {
        #expect(LabelParser.parseLine("F17 B16 Garage sockets: workbench, freezer")
            == .module(code: "F17", type: .breaker, rating: "B16", label: "Garage sockets: workbench, freezer"))
    }

    @Test func parsesTableRow() {
        #expect(LabelParser.parseLine("F3 | B16 | Dishwasher")
            == .module(code: "F3", type: .breaker, rating: "B16", label: "Dishwasher"))
    }

    @Test func parsesRCDAndMain() {
        #expect(LabelParser.parseLine("FI1 40A 30mA ground floor")
            == .module(code: "FI1", type: .rcd, rating: "40 A 30 mA", label: "ground floor"))
        #expect(LabelParser.parseLine("Q1 3x63A Main switch")
            == .module(code: "Q1", type: .main, rating: "3×63 A", label: "Main switch"))
    }

    @Test func parsesPorts() {
        #expect(LabelParser.parseLine("Port 15 garage workbench, PoE camera")
            == .port(n: 15, text: "garage workbench, PoE camera", poe: true))
        #expect(LabelParser.parseLine("P4 Office desk") == .port(n: 4, text: "Office desk", poe: false))
    }

    @Test func skipsNoise() {
        let parsed = LabelParser.parse("Code | Rating | Label\nF1 B16 Kitchen\n\nhello world\nP2 Hallway")
        #expect(parsed.count == 2)
    }
}

struct RepositoryTests {
    @Test func listsAndLoadsSites() async throws {
        let repository = InMemoryFioRepository.sample
        let sites = try await repository.sites()
        #expect(sites.map(\.id) == [SeedData.homeID, SeedData.gardenHouseID])
        let snapshot = try await repository.snapshot(of: SeedData.homeID)
        #expect(snapshot.site.name == "Sonnenweg 12")
    }

    @Test func unknownSiteThrows() async {
        await #expect(throws: FioRepositoryError.siteNotFound("nope")) {
            try await InMemoryFioRepository.sample.snapshot(of: "nope")
        }
    }
}

struct SpokenAnswerTests {
    let index = SiteIndex(SeedData.home)

    @Test func singleBreaker() {
        let text = index.spokenAnswer(index.answer(question: "which breaker is the dishwasher"))
        #expect(text == "Switch off F3 (Dishwasher), row 2, slot 7. If you can't find it, FI1 cuts it too.")
    }

    @Test func ambiguousQuestionListsOptions() {
        let text = index.spokenAnswer(index.answer(question: "mirror light"))
        #expect(text == "It could be F5 for the Guest WC mirror light or F9 for the Bathroom mirror light.")
    }

    @Test func nothingFound() {
        #expect(index.spokenAnswer([]) == "I couldn't find that in Sonnenweg 12.")
    }
}
