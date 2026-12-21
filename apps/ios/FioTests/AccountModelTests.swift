import FioKit
import Foundation
import Testing

@testable import Fio

@MainActor struct AccountModelTests {
    func make(_ repository: any SiteRepository) -> AppModel {
        AppModel(repository: repository, defaults: UserDefaults(suiteName: UUID().uuidString)!)
    }

    @Test func switchingRepositoriesOpensTheirFirstSite() async {
        let m = make(InMemorySiteRepository([SeedData.home]))
        await m.start()
        await m.use(InMemorySiteRepository([SeedData.gardenHouse]))
        #expect(m.sites.map(\.id) == [SeedData.gardenHouseID])
        #expect(m.siteID == SeedData.gardenHouseID)
    }

    @Test func switchingToAnEmptyAccountStartsSetup() async {
        let m = make(InMemorySiteRepository([SeedData.home]))
        await m.start()
        await m.use(InMemorySiteRepository([]))
        #expect(m.siteID == nil)
        #expect(m.flow == .setup(nil))
    }

    @Test func reloadingPicksUpEditsFromElsewhere() async throws {
        let repository = InMemorySiteRepository([SeedData.home])
        let m = make(repository)
        await m.start()
        _ = try await repository.rename(SeedData.homeID, to: "Home")
        await m.reloadSites()
        #expect(m.index?.site.name == "Home")
    }

    @Test func reloadingMovesOnWhenTheOpenSiteIsGone() async throws {
        let repository = InMemorySiteRepository(SeedData.sites)
        let m = make(repository)
        await m.start()
        try await repository.remove(SeedData.homeID)
        await m.reloadSites()
        #expect(m.siteID == SeedData.gardenHouseID)
    }
}
