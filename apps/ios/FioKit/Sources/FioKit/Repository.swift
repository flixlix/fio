import Foundation

public protocol SiteRepository: Sendable {
    func list() async throws -> [SiteSummary]
    func get(_ id: SiteID) async throws -> Site?
    func save(_ site: Site) async throws -> Site
    func remove(_ id: SiteID) async throws
}

public actor InMemorySiteRepository: SiteRepository {
    private var sites: [SiteID: Site]
    private let now: @Sendable () -> Date

    public init(_ sites: [Site] = [], now: @escaping @Sendable () -> Date = Date.init) {
        self.sites = Dictionary(sites.map { ($0.id, $0) }, uniquingKeysWith: { _, last in last })
        self.now = now
    }

    public static var sample: InMemorySiteRepository {
        InMemorySiteRepository(SeedData.sites)
    }

    public func list() async throws -> [SiteSummary] {
        sites.values.map(SiteSummary.init).sorted { $0.updatedAt > $1.updatedAt }
    }

    public func get(_ id: SiteID) async throws -> Site? {
        sites[id]
    }

    public func save(_ site: Site) async throws -> Site {
        var saved = site
        saved.version = max(sites[site.id]?.version ?? 0, site.version) + 1
        saved.updatedAt = Self.timestamp(now())
        sites[saved.id] = saved
        return saved
    }

    public func remove(_ id: SiteID) async throws {
        sites[id] = nil
    }

    static func timestamp(_ date: Date) -> String {
        date.formatted(Date.ISO8601FormatStyle(includingFractionalSeconds: true))
    }
}
