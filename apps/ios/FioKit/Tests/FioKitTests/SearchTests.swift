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
        #expect(results.map(\.switchID) == ["sw_f10"])
        #expect(results.first?.matches.map(\.name) == ["Mirror light"])
    }

    @Test func groupsMatchesByBreaker() {
        let results = index.search("kitchen socket")
        #expect(results.map(\.switchID) == ["sw_f1"])
        #expect(
            results.first?.matches.map(\.name) == ["Counter sockets left", "Counter sockets right", "Coffee machine"])
    }

    @Test func ignoresCaseAndDiacritics() {
        #expect(index.search("KÏTCHEN Oven").first?.switchID == "sw_f4")
    }

    @Test func codeTokensMatchWholeWords() {
        let results = index.search("F1")
        #expect(results.first?.switchID == "sw_f1")
        #expect(results.first?.isDirect == true)
        #expect(!results.contains { $0.switchID == "sw_f15" })
    }

    @Test func directHitOnRCD() {
        let results = index.search("FI2")
        #expect(results.first?.switchID == "sw_fi2")
        #expect(results.first?.isDirect == true)
    }

    @Test func findsASwitchByTheWordsOnThePanel() {
        var oven = sw("A1", row: 1)
        oven.label = "Backofen Küche"
        var empty = sw("A2", row: 1)
        empty.label = Switch.nothingFoundLabel
        let index = SiteIndex(site([panel(rows: 1, [oven, empty])]))
        #expect(index.named.map(\.id) == [oven.id])
        #expect(index.search("kuche backofen").map(\.switchID) == [oven.id])
        #expect(index.search("nothing").isEmpty)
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
        #expect(answers.first?.feeder?.code == "FI1")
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
        #expect(DeepLink.parse("https://app.fio.how/s/site_seed") == DeepLink(site: "site_seed"))
        #expect(DeepLink.parse("https://fio.how/s/site_seed/f8") == DeepLink(site: "site_seed", key: "f8"))
        #expect(DeepLink.parse("https://app.fio.how/s/site_seed#fi1") == DeepLink(site: "site_seed", key: "fi1"))
    }

    @Test func parsesHomeLinks() {
        #expect(DeepLink.parse("https://app.fio.how/home/seed") == DeepLink(site: "site_seed"))
        #expect(DeepLink.parse("https://app.fio.how/home/seed/b/F8") == DeepLink(site: "site_seed", key: "f8"))
        #expect(DeepLink.parse("https://app.fio.how/home/site_seed") == DeepLink(site: "site_seed"))
        let token = "exampleexampleexample1"
        #expect(DeepLink.parse("https://app.fio.how/home/\(token)") == DeepLink(site: token))
    }

    @Test func rejectsForeignLinks() {
        #expect(DeepLink.parse("https://example.com/s/site_seed") == nil)
        #expect(DeepLink.parse("https://app.fio.how/about") == nil)
        #expect(DeepLink.parse("mailto:someone@fio.how") == nil)
        #expect(DeepLink.parse("not a url") == nil)
    }

    @Test func roundTrips() {
        let link = DeepLink(site: "garden-house", key: "f2")
        #expect(DeepLink.parse(link.universalURL) == link)
        #expect(DeepLink.parse(link.appURL) == link)
        #expect(link.universalURL.absoluteString == "https://app.fio.how/s/garden-house/b/f2")
        let home = DeepLink(site: "site_seed", key: "f2")
        #expect(home.universalURL.absoluteString == "https://app.fio.how/home/seed/b/f2")
        #expect(DeepLink.parse(home.universalURL) == home)
        #expect(link.appURL.absoluteString == "fio://site/garden-house/f2")
    }
}

struct LabelParserTests {
    @Test func parsesBreakerLabel() {
        #expect(
            LabelParser.parseLine("F17 B16 Garage sockets: workbench, freezer")
                == ParsedLabel(code: "F17", rating: "B16", label: "Garage sockets: workbench, freezer"))
    }

    @Test func parsesTableRow() {
        #expect(
            LabelParser.parseLine("F3 | B16 | Dishwasher")
                == ParsedLabel(code: "F3", rating: "B16", label: "Dishwasher"))
    }

    @Test func parsesRCDAndMain() {
        #expect(
            LabelParser.parseLine("FI1 40A 30mA ground floor")
                == ParsedLabel(code: "FI1", rating: "40 A 30 mA", label: "ground floor"))
        #expect(
            LabelParser.parseLine("Q1 3x63A Main switch")
                == ParsedLabel(code: "Q1", rating: "3×63 A", label: "Main switch"))
    }

    @Test func skipsNoise() {
        let parsed = LabelParser.parse("Code | Rating | Label\nF1 B16 Kitchen\n\nhello world\nF2 Hallway")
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
