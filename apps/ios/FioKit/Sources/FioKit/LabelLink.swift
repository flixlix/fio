import Foundation

public struct LabelLink: Codable, Hashable, Sendable {
    public var id: String
    public var url: URL
}

extension FioAPI {
    public func labelLink(for site: SiteID, saved: LabelLink?, on date: Date = Date()) async throws -> LabelLink {
        if let saved, try await listShareLinks(of: site).contains(where: { $0.id == saved.id && $0.isLasting }) {
            return saved
        }
        let day = date.formatted(.dateTime.day().month(.abbreviated).year().locale(Locale(identifier: "en_GB")))
        return try await createShareLink(to: site, named: "Printed labels \(day)")
    }
}

struct ShareLinkSummary: Decodable {
    var id: String
    var revokedAt: String?
    var expiresAt: String?

    var isLasting: Bool { revokedAt == nil && expiresAt == nil }
}
