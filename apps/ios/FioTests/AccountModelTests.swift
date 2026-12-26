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

    @Test func signingInDuringSetupStaysInSetup() async {
        let m = make(InMemorySiteRepository([SeedData.home]))
        await m.start()
        m.flow = .setup(SeedData.homeID)
        await m.join(InMemorySiteRepository([SeedData.home, SeedData.gardenHouse]))
        #expect(m.flow == .setup(SeedData.homeID))
        #expect(m.siteID == SeedData.homeID)
        #expect(m.sites.count == 2)
    }

    @Test func signingInWhileEditingLabelsKeepsTheHomeOpen() async {
        let m = make(InMemorySiteRepository([SeedData.home]))
        await m.start()
        m.editsLabels = true
        await m.join(InMemorySiteRepository([SeedData.gardenHouse, SeedData.home]))
        #expect(m.editsLabels)
        #expect(m.siteID == SeedData.homeID)
        #expect(m.index?.site.id == SeedData.homeID)
        #expect(m.sites.count == 2)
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
