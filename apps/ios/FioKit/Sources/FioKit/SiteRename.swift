import Foundation

public enum SiteNameError: Error, Equatable, Sendable {
    case empty
}

extension SiteRepository {
    public func rename(_ id: SiteID, to name: String) async throws -> Site? {
        let trimmed = name.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else { throw SiteNameError.empty }
        guard let site = try await get(id) else { return nil }
        guard site.name != trimmed else { return site }
        return try await save(site.applying([.siteRename(name: trimmed)]))
    }
}
