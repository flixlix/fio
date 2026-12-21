import Foundation
import Testing
@testable import FioKit

struct SeedDataTests {
    let index = SiteIndex(SeedData.home)

    @Test func matchesTheSharedSeed() {
        #expect(SeedData.home.name == "Lindenweg 12")
        #expect(SeedData.home.floors.flatMap(\.rooms).count == 14)
        #expect(index.rcds.count == 2)
        #expect(index.breakers.count == 19)
        #expect(index.switches.count == 23)
        #expect(SeedData.home.cabinets.first?.ports.count == 14)
        #expect(SeedData.home.cabinets.first?.portCount == 24)
    }

    @Test func everyRCDReferenceResolves() {
        for sw in index.switches {
            if sw.rcdId != nil {
                #expect(index.rcd(protecting: sw) != nil, "\(sw.code) has a bad rcdId")
            }
        }
    }

    @Test func everyRoomReferenceResolves() {
        for sw in index.switches {
            for thing in sw.things {
                #expect(index.room(id: thing.roomId) != nil, "\(thing.name) has a bad roomId")
            }
        }
        for item in index.allPorts {
            #expect(index.room(id: item.port.roomId) != nil, "Port \(item.port.n) has a bad roomId")
        }
    }

    @Test func idsAreUniqueAcrossTheSite() {
        let site = SeedData.home
        let groups: [[String]] = [
            site.floors.map(\.id),
            site.floors.flatMap { $0.rooms.map(\.id) },
            site.panels.map(\.id),
            index.switches.map(\.id),
            index.switches.flatMap { $0.things.map(\.id) },
            site.cabinets.map(\.id),
        ]
        let ids = groups.flatMap { $0 }
        #expect(Set(ids).count == ids.count)
    }
}

struct SiteFileTests {
    @Test func roundTripsThroughTheExportFormat() throws {
        let data = try SiteFile.export(SeedData.home)
        let text = String(decoding: data, as: UTF8.self)
        #expect(text.contains("\"format\" : \"fio.site\""))
        #expect(text.contains("\"rcdId\" : null"))
        #expect(try SiteFile.import(data) == SeedData.home)
    }

    @Test func readsABareSiteFromTheWebApp() throws {
        let json = """
        {"schemaVersion":2,"id":"site_x","name":"Home","updatedAt":"2026-12-01T09:00:00.000Z",
         "floors":[{"id":"floor_a","name":"Ground floor","rooms":[{"id":"room_k","name":"Kitchen"}]}],
         "panels":[{"id":"panel_a","name":"Main panel","roomId":null,"rowCount":1,"slotsPerRow":12,"switches":[
           {"id":"mod_a","code":"FI1","type":"rcd","rating":"40 A 30 mA","label":"","row":1,"slots":2,"rcdId":null,"things":[]},
           {"id":"mod_b","code":"F1","type":"breaker","rating":"B16","label":"Kitchen","row":1,"slots":1,"rcdId":"mod_a",
            "things":[{"id":"pt_a","roomId":"room_k","name":"Sockets","kind":"socket"}]}]}],
         "cabinets":[{"id":"cab_a","name":"Cabinet","roomId":null,"portCount":8,"ports":[{"n":3,"roomId":"room_k","jack":"Counter","device":"","poe":false}]}]}
        """
        let index = SiteIndex(try SiteFile.import(Data(json.utf8)))
        #expect(index.rcd(protecting: index.sw(id: "mod_b")!)?.code == "FI1")
        #expect(index.port(cabinetID: "cab_a", n: 3)?.jack == "Counter")
        #expect(index.contents(ofRoom: "room_k")?.breakers.map(\.sw.code) == ["F1"])
    }

    @Test func upgradesASchemaOneSite() throws {
        let json = """
        {"schemaVersion":1,"id":"site_x","name":"Home","updatedAt":"2026-12-01T09:00:00.000Z","floors":[],
         "panels":[{"id":"panel_a","name":"Main panel","roomId":null,"rowCount":1,"unitsPerRow":12,"modules":[
           {"id":"mod_b","code":"F1","type":"breaker","rating":"B16","label":"Kitchen","row":1,"units":2,"rcdId":null,
            "points":[{"id":"pt_a","roomId":null,"name":"Oven","kind":"appliance"}]}]}],
         "cabinets":[]}
        """
        let site = try SiteFile.import(Data(json.utf8))
        #expect(site.schemaVersion == 2)
        #expect(site.panels[0].slotsPerRow == 12)
        #expect(site.panels[0].switches[0].slots == 2)
        #expect(site.panels[0].switches[0].things.map(\.name) == ["Oven"])
    }

    @Test func versionDefaultsToZeroAndRoundTrips() throws {
        let json = #"{"schemaVersion":2,"id":"s","name":"Home","updatedAt":"2026-12-01T09:00:00.000Z","floors":[],"panels":[],"cabinets":[]}"#
        #expect(try SiteFile.import(Data(json.utf8)).version == 0)
        var site = SeedData.gardenHouse
        site.version = 7
        let text = String(decoding: try SiteFile.export(site), as: UTF8.self)
        #expect(text.contains("\"version\" : 7"))
        #expect(try SiteFile.import(Data(text.utf8)).version == 7)
    }

    @Test func rejectsOtherFiles() {
        #expect(throws: SiteFile.ImportError.notJSON) { try SiteFile.import(Data("nope".utf8)) }
        #expect(throws: SiteFile.ImportError.notAFioSite) { try SiteFile.import(Data("{\"hello\":1}".utf8)) }
        var site = SeedData.gardenHouse
        site.schemaVersion = 3
        #expect(throws: SiteFile.ImportError.unsupportedVersion(3)) {
            try SiteFile.import(try JSONEncoder().encode(site))
        }
    }
}

struct SiteIndexTests {
    let index = SiteIndex(SeedData.home)

    @Test func layoutFollowsArrayOrder() {
        let layout = index.layouts[0]
        #expect(layout.rows.map(\.number) == [1, 2, 3])
        #expect(layout.rows[0].switches.map(\.sw.code) == ["Q1", "SPD", "FI1", "F1", "F2", "F3", "F4"])
        #expect(layout.rows[0].switches.map(\.slot) == [1, 4, 5, 7, 8, 9, 12])
        #expect(layout.rows.allSatisfy { !$0.overflow })
        #expect(layout.columns == 12)
        #expect(!layout.rows[1].overflow)
    }

    @Test func emptyRowsStillAppear() {
        var panel = SeedData.gardenHouse.panels[0]
        panel.rowCount = 2
        #expect(PanelLayout(panel).rows.map(\.switches.count) == [3, 0])
    }

    @Test func locationSaysWhereInWords() {
        #expect(index.location(of: index.sw(key: "f1")!) == "Top row, 4th from the left")
    }

    @Test func rcdProtectsItsBreakers() {
        let codes = index.breakers(protectedBy: index.sw(key: "fi1")!).map(\.code)
        #expect(codes == ["F1", "F2", "F3", "F4", "F5", "F6", "F7"])
        #expect(index.rcd(protecting: index.sw(key: "f16")!) == nil)
    }

    @Test func roomContentsGroupByBreakerAndPorts() {
        let kitchen = index.contents(ofRoom: "room_kitchen")!
        #expect(kitchen.room.name == "Kitchen")
        #expect(kitchen.floor?.name == "Ground floor")
        #expect(kitchen.breakers.map(\.sw.code) == ["F1", "F2", "F3", "F4", "F5"])
        #expect(kitchen.ports.map(\.port.n) == [10])
        #expect(index.contents(ofRoom: "room_nowhere") == nil)
    }

    @Test func targetsResolveFromKeys() {
        guard case .sw(let sw) = index.target(forKey: "F4") else { Issue.record("F4 not found"); return }
        #expect(sw.label == "Oven")
        guard case .port("cab_main", 9, let port) = index.target(forKey: "p9") else { Issue.record("p9 not found"); return }
        #expect(port?.poe == true)
        guard case .port("cab_main", 20, nil) = index.target(forKey: "p20") else { Issue.record("spare port not found"); return }
        #expect(index.target(forKey: "p25") == nil)
        #expect(index.target(forKey: "x9") == nil)
    }
}

struct MultiPanelTests {
    let index: SiteIndex = {
        var site = SeedData.gardenHouse
        var second = site.panels[0]
        second.id = "panel_attic"
        second.name = "Attic panel"
        second.switches = [
            Switch(id: "mod_attic_f1", code: "F1", type: .breaker, rating: "B16", label: "Attic", row: 1, slots: 1, rcdId: "mod_gh_fi1", things: [])
        ]
        site.panels.append(second)
        site.cabinets.append(Cabinet(id: "cab_attic", name: "Attic switch", roomId: nil, portCount: 8, ports: [
            Port(n: 2, roomId: "room_gh_storage", jack: "Wall", device: "Camera", poe: true)
        ]))
        return SiteIndex(site)
    }()

    @Test func duplicateCodesGetIDKeys() {
        let attic = index.sw(id: "mod_attic_f1")!
        #expect(index.key(for: attic) == "m-mod-attic-f1")
        #expect(index.sw(key: "m-mod-attic-f1") == attic)
        #expect(index.sw(key: "fi1")?.id == "mod_gh_fi1")
        #expect(index.sw(key: "f1") == nil)
    }

    @Test func locationNamesThePanel() {
        #expect(index.location(of: index.sw(id: "mod_attic_f1")!) == "Attic panel, the only switch")
    }

    @Test func rcdMustBeInTheSamePanel() {
        #expect(index.rcd(protecting: index.sw(id: "mod_attic_f1")!) == nil)
        #expect(index.breakers(protectedBy: index.sw(id: "mod_gh_fi1")!).map(\.id) == ["mod_gh_f1", "mod_gh_f2"])
    }

    @Test func secondCabinetPortsHaveTheirOwnKeys() {
        #expect(index.key(forPort: 2, cabinetID: "cab_attic") == "cab-attic-p2")
        #expect(index.key(forPort: 1, cabinetID: "cab_garden") == "p1")
        guard case .port("cab_attic", 2, let port) = index.target(forKey: "cab-attic-p2") else { Issue.record("attic port not found"); return }
        #expect(port?.device == "Camera")
        #expect(index.search("camera").map(\.feed) == [.port(cabinetID: "cab_attic", n: 2)])
    }
}

struct SearchTests {
    let index = SiteIndex(SeedData.home)

    @Test func emptyQueryHasNoResults() {
        #expect(index.search("  ").isEmpty)
    }

    @Test func findsBreakerForALight() {
        let results = index.search("bathroom mirror light")
        #expect(results.map(\.feed) == [.sw("mod_f10")])
        #expect(results.first?.matches.map(\.name) == ["Mirror light"])
    }

    @Test func groupsMatchesByBreaker() {
        let results = index.search("kitchen socket")
        #expect(results.map(\.feed) == [.sw("mod_f1")])
        #expect(results.first?.matches.map(\.name) == ["Counter sockets left", "Counter sockets right", "Coffee machine"])
    }

    @Test func ignoresCaseAndDiacritics() {
        #expect(index.search("KÏTCHEN Oven").first?.feed == .sw("mod_f4"))
    }

    @Test func codeTokensMatchWholeWords() {
        let results = index.search("F1")
        #expect(results.first?.feed == .sw("mod_f1"))
        #expect(results.first?.isDirect == true)
        #expect(!results.contains { $0.feed == .sw("mod_f15") })
    }

    @Test func directHitOnRCD() {
        let results = index.search("FI2")
        #expect(results.first?.feed == .sw("mod_fi2"))
        #expect(results.first?.isDirect == true)
    }

    @Test func findsPortsByDevice() {
        let feeds = index.search("doorbell").map(\.feed)
        #expect(feeds.contains(.port(cabinetID: "cab_main", n: 12)))
        #expect(feeds.contains(.sw("mod_f18")))
    }

    @Test func findsPoEPorts() {
        let feeds = index.search("poe").map(\.feed)
        #expect(feeds == [3, 9, 11, 12].map { .port(cabinetID: "cab_main", n: $0) })
    }

    @Test func noMatch() {
        #expect(index.search("sauna").isEmpty)
    }
}

struct AnswerTests {
    let index = SiteIndex(SeedData.home)

    @Test func whichBreakerIsTheKitchenLight() {
        let answers = index.answer(question: "Which breaker is the kitchen light?")
        #expect(answers.map(\.breaker.code) == ["F5"])
        #expect(answers.first?.rcd?.code == "FI1")
        #expect(answers.first?.matches.map(\.name) == ["Ceiling spots"])
    }

    @Test func fallsBackToBestPartialMatch() {
        let answers = index.answer(question: "what do I switch off for the dishwasher drain")
        #expect(answers.map(\.breaker.code) == ["F2"])
    }

    @Test func nothingForStopWordsOnly() {
        #expect(index.answer(question: "which breaker is it?").isEmpty)
    }
}

struct DeepLinkTests {
    @Test func parsesCustomScheme() {
        #expect(DeepLink.parse("fio://site/site_seed") == DeepLink(site: "site_seed"))
        #expect(DeepLink.parse("fio://site/site_seed/F7") == DeepLink(site: "site_seed", key: "f7"))
    }

    @Test func parsesUniversalLinks() {
        #expect(DeepLink.parse("https://fio.app/s/site_seed") == DeepLink(site: "site_seed"))
        #expect(DeepLink.parse("https://www.fio.app/s/site_seed/p8") == DeepLink(site: "site_seed", key: "p8"))
        #expect(DeepLink.parse("https://fio.app/s/site_seed#fi1") == DeepLink(site: "site_seed", key: "fi1"))
    }

    @Test func rejectsForeignLinks() {
        #expect(DeepLink.parse("https://example.com/s/site_seed") == nil)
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
            == .sw(code: "F17", type: .breaker, rating: "B16", label: "Garage sockets: workbench, freezer"))
    }

    @Test func parsesTableRow() {
        #expect(LabelParser.parseLine("F3 | B16 | Dishwasher")
            == .sw(code: "F3", type: .breaker, rating: "B16", label: "Dishwasher"))
    }

    @Test func parsesRCDAndMain() {
        #expect(LabelParser.parseLine("FI1 40A 30mA ground floor")
            == .sw(code: "FI1", type: .rcd, rating: "40 A 30 mA", label: "ground floor"))
        #expect(LabelParser.parseLine("Q1 3x63A Main switch")
            == .sw(code: "Q1", type: .main, rating: "3×63 A", label: "Main switch"))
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


struct SpokenAnswerTests {
    let index = SiteIndex(SeedData.home)

    @Test func singleBreaker() {
        let text = index.spokenAnswer(index.answer(question: "which breaker is the dishwasher"))
        #expect(text == "Switch off F2 (Dishwasher), top row, 3rd from the right. If you can't find it, FI1 cuts it too.")
    }

    @Test func ambiguousQuestionListsOptions() {
        let text = index.spokenAnswer(index.answer(question: "mirror light"))
        #expect(text == "It could be F5 for the Guest WC mirror light or F10 for the Bathroom mirror light.")
    }

    @Test func nothingFound() {
        #expect(index.spokenAnswer([]) == "I couldn't find that in Lindenweg 12.")
    }
}

struct RepositoryTests {
    @Test func listsNewestFirstAndLoads() async throws {
        let repository = InMemorySiteRepository.sample
        let sites = try await repository.list()
        #expect(sites.map(\.id) == [SeedData.homeID, SeedData.gardenHouseID])
        #expect(try await repository.get(SeedData.homeID)?.name == "Lindenweg 12")
        #expect(try await repository.get("nope") == nil)
    }

    @Test func saveStampsAndRemoveDeletes() async throws {
        let repository = InMemorySiteRepository(SeedData.sites, now: { Date(timeIntervalSince1970: 1_800_000_000) })
        var site = SeedData.gardenHouse
        site.name = "Shed"
        let saved = try await repository.save(site)
        #expect(saved.updatedAt == "2027-01-15T08:00:00.000Z")
        #expect(saved.version == 1)
        #expect(try await repository.save(site).version == 2)
        #expect(try await repository.list().first?.name == "Shed")
        try await repository.remove(SeedData.gardenHouseID)
        #expect(try await repository.list().map(\.id) == [SeedData.homeID])
    }
}
