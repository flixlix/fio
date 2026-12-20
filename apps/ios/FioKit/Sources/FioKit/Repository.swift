import Foundation

public enum FioRepositoryError: Error, Equatable, Sendable {
    case siteNotFound(SiteID)
}

public protocol FioRepository: Sendable {
    func sites() async throws -> [SiteSummary]
    func snapshot(of site: SiteID) async throws -> SiteSnapshot
}

public actor InMemoryFioRepository: FioRepository {
    private var order: [SiteID]
    private var store: [SiteID: SiteSnapshot]

    public init(sites: [(id: SiteID, snapshot: SiteSnapshot)]) {
        order = sites.map(\.id)
        store = Dictionary(sites.map { ($0.id, $0.snapshot) }, uniquingKeysWith: { _, last in last })
    }

    public static var sample: InMemoryFioRepository {
        InMemoryFioRepository(sites: SeedData.sites)
    }

    public func sites() async throws -> [SiteSummary] {
        order.compactMap { id in store[id].map { SiteSummary(id: id, name: $0.site.name) } }
    }

    public func snapshot(of site: SiteID) async throws -> SiteSnapshot {
        guard let snapshot = store[site] else { throw FioRepositoryError.siteNotFound(site) }
        return snapshot
    }
}
