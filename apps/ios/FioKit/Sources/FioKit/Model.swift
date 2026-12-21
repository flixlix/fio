import Foundation

public typealias SiteID = String

public enum SwitchType: String, Codable, CaseIterable, Hashable, Sendable {
    case breaker
    case rcd
    case main
    case other
}

public enum ThingKind: String, Codable, CaseIterable, Hashable, Sendable {
    case light
    case socket
    case appliance
}

public struct Room: Codable, Hashable, Identifiable, Sendable {
    public var id: String
    public var name: String

    public init(id: String, name: String) {
        self.id = id
        self.name = name
    }
}

public struct Floor: Codable, Hashable, Identifiable, Sendable {
    public var id: String
    public var name: String
    public var rooms: [Room]

    public init(id: String, name: String, rooms: [Room]) {
        self.id = id
        self.name = name
        self.rooms = rooms
    }
}

public struct Thing: Codable, Hashable, Identifiable, Sendable {
    public var id: String
    public var roomId: String?
    public var name: String
    public var kind: ThingKind

    public init(id: String, roomId: String?, name: String, kind: ThingKind) {
        self.id = id
        self.roomId = roomId
        self.name = name
        self.kind = kind
    }

    public func encode(to encoder: any Encoder) throws {
        var c = encoder.container(keyedBy: CodingKeys.self)
        try c.encode(id, forKey: .id)
        try c.encode(roomId, forKey: .roomId)
        try c.encode(name, forKey: .name)
        try c.encode(kind, forKey: .kind)
    }
}

public struct Switch: Codable, Hashable, Identifiable, Sendable {
    public var id: String
    public var code: String
    public var type: SwitchType
    public var rating: String
    public var label: String
    public var row: Int
    public var slots: Int
    public var rcdId: String?
    public var things: [Thing]

    public init(
        id: String,
        code: String,
        type: SwitchType,
        rating: String,
        label: String,
        row: Int,
        slots: Int,
        rcdId: String?,
        things: [Thing]
    ) {
        self.id = id
        self.code = code
        self.type = type
        self.rating = rating
        self.label = label
        self.row = row
        self.slots = slots
        self.rcdId = rcdId
        self.things = things
    }

    public func encode(to encoder: any Encoder) throws {
        var c = encoder.container(keyedBy: CodingKeys.self)
        try c.encode(id, forKey: .id)
        try c.encode(code, forKey: .code)
        try c.encode(type, forKey: .type)
        try c.encode(rating, forKey: .rating)
        try c.encode(label, forKey: .label)
        try c.encode(row, forKey: .row)
        try c.encode(slots, forKey: .slots)
        try c.encode(rcdId, forKey: .rcdId)
        try c.encode(things, forKey: .things)
    }
}

public struct Panel: Codable, Hashable, Identifiable, Sendable {
    public var id: String
    public var name: String
    public var roomId: String?
    public var rowCount: Int
    public var slotsPerRow: Int
    public var switches: [Switch]

    public init(id: String, name: String, roomId: String?, rowCount: Int, slotsPerRow: Int, switches: [Switch]) {
        self.id = id
        self.name = name
        self.roomId = roomId
        self.rowCount = rowCount
        self.slotsPerRow = slotsPerRow
        self.switches = switches
    }

    public func encode(to encoder: any Encoder) throws {
        var c = encoder.container(keyedBy: CodingKeys.self)
        try c.encode(id, forKey: .id)
        try c.encode(name, forKey: .name)
        try c.encode(roomId, forKey: .roomId)
        try c.encode(rowCount, forKey: .rowCount)
        try c.encode(slotsPerRow, forKey: .slotsPerRow)
        try c.encode(switches, forKey: .switches)
    }
}

public struct Port: Codable, Hashable, Sendable {
    public var n: Int
    public var roomId: String?
    public var jack: String
    public var device: String
    public var poe: Bool

    public init(n: Int, roomId: String?, jack: String, device: String, poe: Bool) {
        self.n = n
        self.roomId = roomId
        self.jack = jack
        self.device = device
        self.poe = poe
    }

    public func encode(to encoder: any Encoder) throws {
        var c = encoder.container(keyedBy: CodingKeys.self)
        try c.encode(n, forKey: .n)
        try c.encode(roomId, forKey: .roomId)
        try c.encode(jack, forKey: .jack)
        try c.encode(device, forKey: .device)
        try c.encode(poe, forKey: .poe)
    }
}

public struct Cabinet: Codable, Hashable, Identifiable, Sendable {
    public var id: String
    public var name: String
    public var roomId: String?
    public var portCount: Int
    public var ports: [Port]

    public init(id: String, name: String, roomId: String?, portCount: Int, ports: [Port]) {
        self.id = id
        self.name = name
        self.roomId = roomId
        self.portCount = portCount
        self.ports = ports
    }

    public func encode(to encoder: any Encoder) throws {
        var c = encoder.container(keyedBy: CodingKeys.self)
        try c.encode(id, forKey: .id)
        try c.encode(name, forKey: .name)
        try c.encode(roomId, forKey: .roomId)
        try c.encode(portCount, forKey: .portCount)
        try c.encode(ports, forKey: .ports)
    }
}

public struct Site: Codable, Hashable, Identifiable, Sendable {
    public static let schemaVersion = 2

    public var schemaVersion: Int
    public var id: SiteID
    public var name: String
    public var version: Int
    public var updatedAt: String
    public var floors: [Floor]
    public var panels: [Panel]
    public var cabinets: [Cabinet]

    public init(
        schemaVersion: Int = Site.schemaVersion,
        id: SiteID,
        name: String,
        version: Int = 0,
        updatedAt: String,
        floors: [Floor],
        panels: [Panel],
        cabinets: [Cabinet]
    ) {
        self.schemaVersion = schemaVersion
        self.id = id
        self.name = name
        self.version = version
        self.updatedAt = updatedAt
        self.floors = floors
        self.panels = panels
        self.cabinets = cabinets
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
        let body: [String: Any]
        if object["format"] as? String == format, let inner = object["site"] as? [String: Any] {
            body = inner
        } else if object["schemaVersion"] != nil {
            body = object
        } else {
            throw ImportError.notAFioSite
        }
        let site: Site
        do {
            let upgraded = try JSONSerialization.data(withJSONObject: SiteUpgrade.upgrade(body))
            site = try JSONDecoder().decode(Site.self, from: upgraded)
        } catch {
            throw ImportError.notAFioSite
        }
        guard site.schemaVersion == Site.schemaVersion else { throw ImportError.unsupportedVersion(site.schemaVersion) }
        return site
    }
}

enum SiteUpgrade {
    private static let renamedKeys = [
        "modules": "switches",
        "points": "things",
        "units": "slots",
        "unitsPerRow": "slotsPerRow",
    ]

    static func upgrade(_ site: [String: Any]) -> [String: Any] {
        guard site["schemaVersion"] as? Int == 1, var renamed = renameKeys(site) as? [String: Any] else { return site }
        renamed["schemaVersion"] = 2
        return renamed
    }

    private static func renameKeys(_ value: Any) -> Any {
        if let array = value as? [Any] { return array.map(renameKeys) }
        guard let object = value as? [String: Any] else { return value }
        return Dictionary(uniqueKeysWithValues: object.map { (renamedKeys[$0.key] ?? $0.key, renameKeys($0.value)) })
    }
}
