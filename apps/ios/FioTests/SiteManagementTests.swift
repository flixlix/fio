import FioKit
import Foundation
import Testing

@testable import Fio

@MainActor struct SiteManagementTests {
    func make(_ sites: [Site] = SeedData.sites) -> AppModel {
        AppModel(repository: InMemorySiteRepository(sites), defaults: UserDefaults(suiteName: UUID().uuidString)!)
    }

    @Test func renamingTheOpenSiteUpdatesItsName() async {
        let m = make()
        await m.start()
        #expect(await m.rename(site: SeedData.homeID, to: "Home"))
        #expect(m.index?.site.name == "Home")
        #expect(m.sites.contains { $0.id == SeedData.homeID && $0.name == "Home" })
    }

    @Test func renamingAnotherSiteKeepsTheOpenOne() async {
        let m = make()
        await m.start()
        #expect(await m.rename(site: SeedData.gardenHouseID, to: "Shed"))
        #expect(m.siteID == SeedData.homeID)
        #expect(m.index?.site.name == "Lindenweg 12")
    }

    @Test func emptyNameShowsAProblem() async {
        let m = make()
        await m.start()
        #expect(await m.rename(site: SeedData.homeID, to: " ") == false)
        #expect(m.siteProblem == "A site needs a name.")
    }

    @Test func deletingTheOpenSiteOpensTheNextOne() async {
        let m = make()
        await m.start()
        m.setMappingState(MappingState(checked: ["sw_f1"]), for: SeedData.homeID)
        await m.delete(site: SeedData.homeID)
        #expect(m.sites.map(\.id) == [SeedData.gardenHouseID])
        #expect(m.siteID == SeedData.gardenHouseID)
        #expect(m.mappingState(for: SeedData.homeID).checked.isEmpty)
    }

    @Test func deletingTheLastSiteLeavesNothingOpen() async {
        let m = make([SeedData.gardenHouse])
        await m.start()
        m.showsSites = true
        await m.delete(site: SeedData.gardenHouseID)
        #expect(m.sites.isEmpty)
        #expect(m.siteID == nil)
        #expect(m.index == nil)
        #expect(m.showsSites == false)
    }

    @Test func anEmptyAppStartsSetup() async {
        let m = make([])
        await m.start()
        #expect(m.flow == .setup(nil))
    }

    @Test func tryingTheExampleOpensIt() async {
        let m = make([])
        await m.start()
        await m.addExample()
        #expect(m.sites.map(\.id) == [SeedData.homeID])
        #expect(m.siteID == SeedData.homeID)
        #expect(m.flow == nil)
    }
}
