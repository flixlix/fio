import Foundation
import Testing

@testable import FioKit

struct SiteRenameTests {
    @Test func renamesTrimmedAndSaves() async throws {
        let repository = InMemorySiteRepository(SeedData.sites)
        let renamed = try await repository.rename(SeedData.gardenHouseID, to: "  Shed \n")
        #expect(renamed?.name == "Shed")
        #expect(renamed?.version == SeedData.gardenHouse.version + 1)
        #expect(try await repository.list().first { $0.id == SeedData.gardenHouseID }?.name == "Shed")
    }

    @Test func refusesAnEmptyName() async throws {
        let repository = InMemorySiteRepository(SeedData.sites)
        await #expect(throws: SiteNameError.empty) {
            try await repository.rename(SeedData.homeID, to: "   ")
        }
        #expect(try await repository.get(SeedData.homeID)?.name == "Lindenweg 12")
    }

    @Test func sameNameSavesNothing() async throws {
        let repository = InMemorySiteRepository(SeedData.sites)
        let site = try await repository.rename(SeedData.homeID, to: "Lindenweg 12")
        #expect(site?.version == SeedData.home.version)
    }

    @Test func missingSiteGivesNil() async throws {
        let repository = InMemorySiteRepository(SeedData.sites)
        #expect(try await repository.rename("site_gone", to: "Anything") == nil)
    }
}
