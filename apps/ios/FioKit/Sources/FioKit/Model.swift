import Foundation

public typealias SiteID = String

public struct Site: Codable, Hashable, Sendable {
    public var name: String
    public var portCount: Int
    public var floors: [Floor]

    public init(name: String, portCount: Int, floors: [Floor]) {
        self.name = name
        self.portCount = portCount
        self.floors = floors
    }
}

public struct Floor: Codable, Hashable, Sendable {
    public var name: String
    public var rooms: [String]

    public init(name: String, rooms: [String]) {
        self.name = name
        self.rooms = rooms
    }
}

public enum ModuleType: String, Codable, CaseIterable, Hashable, Sendable {
    case breaker
    case rcd
    case main
    case other
}

public enum PointKind: String, Codable, CaseIterable, Hashable, Sendable {
    case light
    case socket
    case appliance
}

public struct Point: Codable, Hashable, Sendable {
    public var room: String
    public var name: String
    public var kind: PointKind

    public init(room: String, name: String, kind: PointKind) {
        self.room = room
        self.name = name
        self.kind = kind
    }
}

public struct Module: Codable, Hashable, Identifiable, Sendable {
    public var id: String
    public var code: String
    public var type: ModuleType
    public var rating: String
    public var label: String
    public var row: Int
    public var pos: Double
    public var units: Int
    public var rcd: String?
    public var points: [Point]

    public init(
        id: String,
        code: String,
        type: ModuleType,
        rating: String,
        label: String,
        row: Int,
        pos: Double,
        units: Int,
        rcd: String?,
        points: [Point]
    ) {
        self.id = id
        self.code = code
        self.type = type
        self.rating = rating
        self.label = label
        self.row = row
        self.pos = pos
        self.units = units
        self.rcd = rcd
        self.points = points
    }
}

public struct Port: Codable, Hashable, Identifiable, Sendable {
    public var n: Int
    public var room: String
    public var jack: String
    public var device: String
    public var poe: Bool

    public var id: Int { n }

    public init(n: Int, room: String, jack: String, device: String, poe: Bool) {
        self.n = n
        self.room = room
        self.jack = jack
        self.device = device
        self.poe = poe
    }
}

public struct SiteSnapshot: Codable, Hashable, Sendable {
    public var site: Site
    public var modules: [Module]
    public var ports: [Port]

    public init(site: Site, modules: [Module], ports: [Port]) {
        self.site = site
        self.modules = modules
        self.ports = ports
    }
}

public struct SiteSummary: Codable, Hashable, Identifiable, Sendable {
    public var id: SiteID
    public var name: String

    public init(id: SiteID, name: String) {
        self.id = id
        self.name = name
    }
}
