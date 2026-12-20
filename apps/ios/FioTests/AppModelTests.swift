import Foundation
import Testing
import FioKit
@testable import Fio

@MainActor struct AppModelTests {
    func make(single: Bool = false) -> AppModel {
        AppModel(repository: InMemorySiteRepository.sample, usesSingleStack: single, defaults: UserDefaults(suiteName: UUID().uuidString)!)
    }

    @Test func startsOnTheMostRecentSite() async {
        let m = make()
        await m.start()
        #expect(m.siteID == SeedData.homeID)
        #expect(m.index?.site.name == "Lindenweg 12")
    }

    @Test func moduleLinkOpensPanel() async {
        let m = make()
        await m.open(URL(string: "https://fio.app/s/site_garden/f2")!)
        #expect(m.siteID == SeedData.gardenHouseID)
        #expect(m.tab == .panel)
        #expect(m.panelPath == [.module("mod_gh_f2")])
    }

    @Test func portLinkOpensNetwork() async {
        let m = make()
        await m.open(URL(string: "fio://site/site_seed/p9")!)
        #expect(m.tab == .network)
        #expect(m.networkPath == [.port(cabinetID: "cab_main", n: 9)])
    }

    @Test func clipUsesFindStack() async {
        let m = make(single: true)
        await m.open(URL(string: "https://fio.app/s/site_seed#fi1")!)
        #expect(m.tab == .find)
        #expect(m.findPath == [.module("mod_fi1")])
    }

    @Test func unknownSiteShowsNotice() async {
        let m = make()
        await m.open(DeepLink(site: "elsewhere"))
        #expect(m.notice != nil)
        #expect(m.siteID == SeedData.homeID)
    }

    @Test func shareLinks() async {
        let m = make()
        await m.start()
        #expect(m.link(for: .module("mod_fi2"))?.universalURL.absoluteString == "https://fio.app/s/site_seed/fi2")
        #expect(m.link(for: .port(cabinetID: "cab_main", n: 3))?.key == "p3")
    }
}
