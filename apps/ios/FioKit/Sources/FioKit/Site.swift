import Foundation

public struct Site: Codable, Hashable, Identifiable, Sendable {
    public static let schemaVersion = 1

    public var schemaVersion: Int
    public var id: SiteID
    public var name: String
    public var version: Int
    public var updatedAt: String
    public var floors: [Floor]
    public var panels: [Panel]
    public var cabinets: [Cabinet]
    public var electricianPhone: String?

    public init(
        schemaVersion: Int = Site.schemaVersion,
        id: SiteID,
        name: String,
        version: Int = 0,
        updatedAt: String,
        floors: [Floor],
        panels: [Panel],
        cabinets: [Cabinet],
        electricianPhone: String? = nil
    ) {
        self.schemaVersion = schemaVersion
        self.id = id
        self.name = name
        self.version = version
        self.updatedAt = updatedAt
        self.floors = floors
        self.panels = panels
        self.cabinets = cabinets
        self.electricianPhone = electricianPhone
    }

    public init(from decoder: any Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        schemaVersion = try c.decode(Int.self, forKey: .schemaVersion)
        id = try c.decode(SiteID.self, forKey: .id)
        name = try c.decode(String.self, forKey: .name)
        version = try c.decodeIfPresent(Int.self, forKey: .version) ?? 0
        updatedAt = try c.decode(String.self, forKey: .updatedAt)
        floors = try c.decode([Floor].self, forKey: .floors)
        panels = try c.decode([Panel].self, forKey: .panels)
        cabinets = try c.decode([Cabinet].self, forKey: .cabinets)
        electricianPhone = try c.decodeIfPresent(String.self, forKey: .electricianPhone)
    }
}

public struct SiteSummary: Codable, Hashable, Identifiable, Sendable {
    public var id: SiteID
    public var name: String
    public var version: Int
    public var updatedAt: String

    public init(id: SiteID, name: String, version: Int, updatedAt: String) {
        self.id = id
        self.name = name
        self.version = version
        self.updatedAt = updatedAt
    }

    public init(_ site: Site) {
        self.init(id: site.id, name: site.name, version: site.version, updatedAt: site.updatedAt)
    }
}

enum SiteFile {
    static let format = "fio.site"

    enum ImportError: Error, Equatable, Sendable {
        case notJSON
        case notAFioSite
        case unsupportedVersion(Int)
    }

    private struct Envelope: Codable {
        var format: String
        var site: Site
    }

    static func export(_ site: Site) throws -> Data {
        let encoder = JSONEncoder()
        encoder.outputFormatting = [.prettyPrinted, .sortedKeys]
        return try encoder.encode(Envelope(format: format, site: site))
    }

    static func `import`(_ data: Data) throws -> Site {
        guard let object = try? JSONSerialization.jsonObject(with: data) as? [String: Any] else {
            throw ImportError.notJSON
        }
        let decoder = JSONDecoder()
        let site: Site
        do {
            if object["format"] as? String == format {
                site = try decoder.decode(Envelope.self, from: data).site
            } else if object["schemaVersion"] != nil {
                site = try decoder.decode(Site.self, from: data)
            } else {
                throw ImportError.notAFioSite
            }
        } catch let error as ImportError {
            throw error
        } catch {
            throw ImportError.notAFioSite
        }
        guard site.schemaVersion == Site.schemaVersion else { throw ImportError.unsupportedVersion(site.schemaVersion) }
        return site
    }
}
