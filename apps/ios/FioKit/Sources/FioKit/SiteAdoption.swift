import Foundation

public enum AdoptOutcome: String, Hashable, Sendable {
    case copied
    case alreadySynced
    case keptBoth
    case kept
}

public struct AdoptReport: Hashable, Sendable {
    public struct Entry: Hashable, Sendable {
        public var id: SiteID
        public var name: String
        public var outcome: AdoptOutcome
    }

    public var sites: [Entry] = []
    public var offline = false
}

public enum SiteAdoption {
    public static let deviceSuffix = " (from this device)"

    public static func adopt(
        from local: any SiteRepository,
        into api: FioAPI,
        newID: @Sendable () -> SiteID = { FioID.make("site") }
    ) async throws -> AdoptReport {
        var report = AdoptReport()
        for summary in try await local.list() {
            guard let site = try await local.get(summary.id) else { continue }
            let outcome: AdoptOutcome
            do {
                outcome = try await adopt(site, into: api, newID: newID)
            } catch FioAPIError.offline {
                report.offline = true
                return report
            } catch FioAPIError.signedOut {
                throw FioAPIError.signedOut
            } catch is FioAPIError {
                report.sites.append(.init(id: site.id, name: site.name, outcome: .kept))
                continue
            }
            try await local.remove(site.id)
            report.sites.append(.init(id: site.id, name: site.name, outcome: outcome))
        }
        return report
    }

    public static func sameContent(_ a: Site, _ b: Site) -> Bool {
        a.name == b.name && a.floors == b.floors && a.panels == b.panels && a.cabinets == b.cabinets
    }

    private static func adopt(_ site: Site, into api: FioAPI, newID: () -> SiteID) async throws -> AdoptOutcome {
        let member = try await api.listSites().contains { $0.id == site.id }
        let remote = member ? try await api.getSite(site.id) : nil
        if let remote, sameContent(remote, site) { return .alreadySynced }
        if remote != nil {
            try await createCopy(of: site, named: site.name + deviceSuffix, into: api, newID: newID)
            return .keptBoth
        }
        do {
            _ = try await api.createSite(site)
        } catch FioAPIError.server(let status, _, _) where status == FioAPIError.conflict {
            try await createCopy(of: site, named: site.name, into: api, newID: newID)
        }
        return .copied
    }

    private static func createCopy(of site: Site, named name: String, into api: FioAPI, newID: () -> SiteID)
        async throws
    {
        var copy = site
        copy.id = newID()
        copy.name = name
        _ = try await api.createSite(copy)
    }
}
