import Foundation
import Testing

@testable import FioKit

struct AccountAPITests {
    @Test func signsInWithTheEmailedCode() async throws {
        let server = FakeServer()
        let client = api(server, signedIn: false)
        try await client.sendCode(to: "luca@example.com")
        #expect(await server.codesSent == ["luca@example.com"])
        let session = try await client.signIn(email: "luca@example.com", code: FakeServer.code)
        #expect(session == AuthSession(token: FakeServer.token, email: "luca@example.com", name: ""))
    }

    @Test func aWrongCodeSaysWhy() async {
        let client = api(FakeServer(), signedIn: false)
        await #expect(throws: FioAPIError.server(status: 400, code: "INVALID_OTP", message: "Invalid OTP")) {
            try await client.signIn(email: "luca@example.com", code: "000000")
        }
    }
}

struct FileSiteRepositoryTests {
    @Test func keepsSitesBetweenLaunches() async throws {
        let directory = temporaryDirectory()
        let saved = try await FileSiteRepository(directory: directory).save(SeedData.home)
        let reopened = FileSiteRepository(directory: directory)
        #expect(try await reopened.get(SeedData.homeID) == saved)
        #expect(try await reopened.list().map(\.id) == [SeedData.homeID])
        try await reopened.remove(SeedData.homeID)
        #expect(try await reopened.list().isEmpty)
    }
}

struct SyncedSiteRepositoryTests {
    @Test func savingUploadsAndKeepsTheServerVersion() async throws {
        let server = FakeServer()
        let repository = SyncedSiteRepository(api: api(server), directory: temporaryDirectory())
        let saved = try await repository.save(SeedData.home)
        #expect(saved.version == 1)
        #expect(await server.sites[SeedData.homeID]?.name == SeedData.home.name)
        let renamed = try await repository.rename(SeedData.homeID, to: "Home")
        #expect(renamed?.version == 2)
        #expect(await server.sites[SeedData.homeID]?.name == "Home")
        #expect(await repository.status() == SyncStatus())
    }

    @Test func editsWaitOfflineAndUploadLater() async throws {
        let server = FakeServer()
        let repository = SyncedSiteRepository(api: api(server), directory: temporaryDirectory())
        await server.setOnline(false)
        _ = try await repository.save(SeedData.home)
        #expect(await repository.status() == SyncStatus(waiting: 1, offline: true))
        #expect(try await repository.get(SeedData.homeID)?.name == SeedData.home.name)
        #expect(try await repository.list().map(\.id) == [SeedData.homeID])
        await server.setOnline(true)
        await repository.flush()
        #expect(await server.sites[SeedData.homeID] != nil)
        #expect(await repository.status() == SyncStatus())
    }

    @Test func waitingEditsSurviveARelaunch() async throws {
        let server = FakeServer()
        let directory = temporaryDirectory()
        await server.setOnline(false)
        _ = try await SyncedSiteRepository(api: api(server), directory: directory).save(SeedData.home)
        await server.setOnline(true)
        let relaunched = SyncedSiteRepository(api: api(server), directory: directory)
        #expect(await relaunched.status().waiting == 1)
        #expect(try await relaunched.list().map(\.id) == [SeedData.homeID])
        #expect(await server.sites[SeedData.homeID] != nil)
    }

    @Test func listingShowsTheAccountsSitesAndDropsOnesRemovedElsewhere() async throws {
        let server = FakeServer([SeedData.home, SeedData.gardenHouse])
        let repository = SyncedSiteRepository(api: api(server), directory: temporaryDirectory())
        #expect(Set(try await repository.list().map(\.id)) == [SeedData.homeID, SeedData.gardenHouseID])
        _ = try await repository.get(SeedData.gardenHouseID)
        try await repository.remove(SeedData.gardenHouseID)
        #expect(await server.sites[SeedData.gardenHouseID] == nil)
        #expect(try await repository.list().map(\.id) == [SeedData.homeID])
        await server.setOnline(false)
        #expect(try await repository.get(SeedData.gardenHouseID) == nil)
    }

    @Test func aSignedOutTokenStopsSyncing() async throws {
        let repository = SyncedSiteRepository(api: api(FakeServer(), signedIn: false), directory: temporaryDirectory())
        _ = try await repository.save(SeedData.home)
        #expect(await repository.status() == SyncStatus(waiting: 1, signedOut: true))
    }

    @Test func signingInAgainResumesSyncing() async throws {
        let server = FakeServer()
        let directory = temporaryDirectory()
        await server.setAccepts(false)
        let repository = SyncedSiteRepository(api: api(server), directory: directory)
        _ = try await repository.save(SeedData.home)
        #expect(try await repository.list().map(\.id) == [SeedData.homeID])
        #expect(await repository.status() == SyncStatus(waiting: 1, signedOut: true))
        await server.setAccepts(true)
        _ = try await repository.list()
        #expect(await repository.status() == SyncStatus())
        #expect(await server.sites[SeedData.homeID] != nil)
    }

    @Test func anEndedSessionIsNoticedWithoutEdits() async throws {
        let server = FakeServer([SeedData.home])
        let repository = SyncedSiteRepository(api: api(server), directory: temporaryDirectory())
        _ = try await repository.get(SeedData.homeID)
        await server.setAccepts(false)
        #expect(try await repository.list().map(\.id) == [SeedData.homeID])
        #expect(try await repository.get(SeedData.homeID) != nil)
        #expect(await repository.status().signedOut)
    }

    @Test func aBusyServerKeepsTheEditWaiting() async throws {
        let server = FakeServer()
        await server.setBusy(true)
        let repository = SyncedSiteRepository(api: api(server), directory: temporaryDirectory())
        _ = try await repository.save(SeedData.home)
        #expect(await repository.status().waiting == 1)
    }

    @Test func forgettingClearsTheDevicesCopy() async throws {
        let server = FakeServer()
        await server.setOnline(false)
        let repository = SyncedSiteRepository(api: api(server), directory: temporaryDirectory())
        _ = try await repository.save(SeedData.home)
        try await repository.forget()
        #expect(try await repository.list().isEmpty)
        #expect(await repository.status().waiting == 0)
    }
}

struct SiteAdoptionTests {
    @Test func copiesThisDevicesSitesIntoTheAccount() async throws {
        var changed = SeedData.home
        changed.name = "Lindenweg 12, upstairs"
        let server = FakeServer([SeedData.home])
        let local = InMemorySiteRepository([changed, SeedData.gardenHouse])
        let report = try await SiteAdoption.adopt(from: local, into: api(server), newID: { "site_copy" })
        #expect(Set(report.sites) == [.copied, .keptBoth])
        #expect(try await local.list().isEmpty)
        #expect(await server.sites["site_copy"]?.name == "Lindenweg 12, upstairs" + SiteAdoption.deviceSuffix)
        #expect(await server.sites[SeedData.gardenHouseID] != nil)
    }

    @Test func aSiteAlreadyInTheAccountIsNotCopiedAgain() async throws {
        let server = FakeServer([SeedData.home])
        let local = InMemorySiteRepository([SeedData.home])
        let report = try await SiteAdoption.adopt(from: local, into: api(server))
        #expect(report.sites == [.alreadySynced])
        #expect(await server.sites.count == 1)
    }

    @Test func offlineKeepsTheSitesOnTheDevice() async throws {
        let server = FakeServer()
        await server.setOnline(false)
        let local = InMemorySiteRepository([SeedData.home])
        let report = try await SiteAdoption.adopt(from: local, into: api(server))
        #expect(report.offline)
        #expect(try await local.list().count == 1)
    }
}
