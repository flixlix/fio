import Foundation
import Testing

@testable import FioKit

struct SearchTests {
    let index = SiteIndex(SeedData.home)

    @Test func emptyQueryHasNoResults() {
        #expect(index.search("  ").isEmpty)
    }

    @Test func findsBreakerForALight() {
        let results = index.search("bathroom mirror light")
        #expect(results.map(\.feed) == [.module("mod_f10")])
        #expect(results.first?.matches.map(\.name) == ["Mirror light"])
    }

    @Test func groupsMatchesByBreaker() {
        let results = index.search("kitchen socket")
        #expect(results.map(\.feed) == [.module("mod_f1")])
        #expect(
            results.first?.matches.map(\.name) == ["Counter sockets left", "Counter sockets right", "Coffee machine"])
    }

    @Test func ignoresCaseAndDiacritics() {
        #expect(index.search("KÏTCHEN Oven").first?.feed == .module("mod_f4"))
    }

    @Test func codeTokensMatchWholeWords() {
        let results = index.search("F1")
        #expect(results.first?.feed == .module("mod_f1"))
        #expect(results.first?.isDirect == true)
        #expect(!results.contains { $0.feed == .module("mod_f15") })
    }

    @Test func directHitOnRCD() {
        let results = index.search("FI2")
        #expect(results.first?.feed == .module("mod_fi2"))
        #expect(results.first?.isDirect == true)
    }

    @Test func findsPortsByDevice() {
        let feeds = index.search("doorbell").map(\.feed)
        #expect(feeds.contains(.port(cabinetID: "cab_main", n: 12)))
        #expect(feeds.contains(.module("mod_f18")))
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
        #expect(
            LabelParser.parseLine("F17 B16 Garage sockets: workbench, freezer")
                == .module(code: "F17", type: .breaker, rating: "B16", label: "Garage sockets: workbench, freezer"))
    }

    @Test func parsesTableRow() {
        #expect(
            LabelParser.parseLine("F3 | B16 | Dishwasher")
                == .module(code: "F3", type: .breaker, rating: "B16", label: "Dishwasher"))
    }

    @Test func parsesRCDAndMain() {
        #expect(
            LabelParser.parseLine("FI1 40A 30mA ground floor")
                == .module(code: "FI1", type: .rcd, rating: "40 A 30 mA", label: "ground floor"))
        #expect(
            LabelParser.parseLine("Q1 3x63A Main switch")
                == .module(code: "Q1", type: .main, rating: "3×63 A", label: "Main switch"))
    }

    @Test func parsesPorts() {
        #expect(
            LabelParser.parseLine("Port 15 garage workbench, PoE camera")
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
        #expect(
            text == "Switch off F2 (Dishwasher), top row, 3rd from the right. If you can't find it, FI1 cuts it too.")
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
