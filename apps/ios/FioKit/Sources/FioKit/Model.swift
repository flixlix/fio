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
    public var feederId: String?
    public var things: [Thing]

    enum CodingKeys: String, CodingKey {
        case id, code, type, rating, label, row, slots, things
        case feederId = "rcdId"
    }

    public init(
        id: String,
        code: String,
        type: SwitchType,
        rating: String,
        label: String,
        row: Int,
        slots: Int,
        feederId: String?,
        things: [Thing]
    ) {
        self.id = id
        self.code = code
        self.type = type
        self.rating = rating
        self.label = label
        self.row = row
        self.slots = slots
        self.feederId = feederId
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
        try c.encode(feederId, forKey: .feederId)
        try c.encode(things, forKey: .things)
    }
}

public struct Panel: Codable, Hashable, Identifiable, Sendable {
    public var id: String
    public var name: String
    public var roomId: String?
    public var rowCount: Int
    public var slotsPerRow: Int
    public var slotWidthMm: Double?
    public var switches: [Switch]

    public init(
        id: String, name: String, roomId: String?, rowCount: Int, slotsPerRow: Int, slotWidthMm: Double? = nil,
        switches: [Switch]
    ) {
        self.id = id
        self.name = name
        self.roomId = roomId
        self.rowCount = rowCount
        self.slotsPerRow = slotsPerRow
        self.slotWidthMm = slotWidthMm
        self.switches = switches
    }

    public func encode(to encoder: any Encoder) throws {
        var c = encoder.container(keyedBy: CodingKeys.self)
        try c.encode(id, forKey: .id)
        try c.encode(name, forKey: .name)
        try c.encode(roomId, forKey: .roomId)
        try c.encode(rowCount, forKey: .rowCount)
        try c.encode(slotsPerRow, forKey: .slotsPerRow)
        try c.encodeIfPresent(slotWidthMm, forKey: .slotWidthMm)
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
