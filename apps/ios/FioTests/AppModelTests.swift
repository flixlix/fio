import Foundation
import Testing
import FioKit
@testable import Fio

@MainActor struct AppModelTests {
    func make(single: Bool = false) -> AppModel {
        AppModel(repository: InMemoryFioRepository.sample, usesSingleStack: single, defaults: UserDefaults(suiteName: UUID().uuidString)!)
    }
    @Test func startsOnFirstSite() async {
        let m = make(); await m.start()
        #expect(m.siteID == SeedData.homeID)
        #expect(m.index?.site.name == "Sonnenweg 12")
    }
    @Test func moduleLinkOpensPanel() async {
        let m = make(); await m.open(URL(string: "https://fio.app/s/garden-house/f2")!)
        #expect(m.siteID == SeedData.gardenHouseID)
        #expect(m.tab == .panel)
        #expect(m.panelPath == [.module("f2")])
    }
    @Test func portLinkOpensNetwork() async {
        let m = make(); await m.open(URL(string: "fio://site/sonnenweg-12/p8")!)
        #expect(m.tab == .network)
        #expect(m.networkPath == [.port(8)])
    }
    @Test func clipUsesFindStack() async {
        let m = make(single: true); await m.open(URL(string: "https://fio.app/s/sonnenweg-12#fi1")!)
        #expect(m.tab == .find)
        #expect(m.findPath == [.module("fi1")])
    }
    @Test func unknownSiteShowsNotice() async {
        let m = make(); await m.open(DeepLink(site: "elsewhere"))
        #expect(m.notice != nil)
        #expect(m.siteID == SeedData.homeID)
    }
    @Test func shareLinks() async {
        let m = make(); await m.start()
        #expect(m.link(for: .module("fi2"))?.universalURL.absoluteString == "https://fio.app/s/sonnenweg-12/fi2")
        #expect(m.link(for: .port(3))?.key == "p3")
    }
}
