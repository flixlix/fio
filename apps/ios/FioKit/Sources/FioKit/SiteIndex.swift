import Foundation

public enum Feed: Hashable, Sendable {
    case module(String)
    case port(Int)
}

public enum EntryKind: String, Hashable, Sendable, CaseIterable {
    case light
    case socket
    case appliance
    case data

    public init(_ kind: PointKind) {
        switch kind {
        case .light: self = .light
        case .socket: self = .socket
        case .appliance: self = .appliance
        }
    }

    var searchWords: String {
        switch self {
        case .light: "light lights lamp lamps ceiling"
        case .socket: "socket sockets outlet outlets plug plugs power"
        case .appliance: "appliance appliances device machine"
        case .data: "network lan ethernet data port jack patch internet wifi"
        }
    }
}

public struct Entry: Hashable, Sendable {
    public var room: String
    public var name: String
    public var kind: EntryKind
    public var feed: Feed
    let haystack: String
    let words: Set<String>
}

public struct PlacedModule: Hashable, Sendable, Identifiable {
    public var module: Module
    public var slot: Int
    public var id: String { module.id }
}

public struct PanelRow: Hashable, Sendable, Identifiable {
    public var number: Int
    public var modules: [PlacedModule]
    public var id: Int { number }
}

public struct RoomContents: Hashable, Sendable {
    public struct Circuit: Hashable, Sendable, Identifiable {
        public var module: Module
        public var points: [Point]
        public var id: String { module.id }
    }

    public var room: String
    public var floor: String?
    public var circuits: [Circuit]
    public var ports: [Port]

    public var isEmpty: Bool { circuits.isEmpty && ports.isEmpty }
}

public struct SiteIndex: Sendable {
    public static let otherRoomsFloor = "Other rooms"

    public let snapshot: SiteSnapshot
    public let modules: [Module]
    public let rows: [PanelRow]
    public let columns: Int
    public let ports: [Port]
    public let floors: [Floor]
    public let entries: [Entry]

    private let moduleByID: [String: Module]
    private let moduleIDByKey: [String: String]
    private let keyByModuleID: [String: String]
    private let slotByModuleID: [String: Int]
    private let portByNumber: [Int: Port]

    public init(_ snapshot: SiteSnapshot) {
        self.snapshot = snapshot

        let sorted = snapshot.modules.sorted { a, b in
            if a.row != b.row { return a.row < b.row }
            if a.pos != b.pos { return a.pos < b.pos }
            return a.code.localizedStandardCompare(b.code) == .orderedAscending
        }
        modules = sorted

        var rows: [PanelRow] = []
        var slots: [String: Int] = [:]
        var columns = 12
        for rowNumber in Array(Set(sorted.map(\.row))).sorted() {
            var slot = 1
            var placed: [PlacedModule] = []
            for module in sorted where module.row == rowNumber {
                placed.append(PlacedModule(module: module, slot: slot))
                slots[module.id] = slot
                slot += max(1, module.units)
            }
            columns = max(columns, slot - 1)
            rows.append(PanelRow(number: rowNumber, modules: placed))
        }
        self.rows = rows
        self.columns = columns
        slotByModuleID = slots

        moduleByID = Dictionary(sorted.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
        var idByKey: [String: String] = [:]
        var keyByID: [String: String] = [:]
        for module in sorted {
            var key = FioText.slug(module.code)
            if key.isEmpty || idByKey[key] != nil || SiteIndex.portNumber(fromKey: key) != nil {
                key = "m-" + FioText.slug(module.id)
            }
            idByKey[key] = module.id
            keyByID[module.id] = key
        }
        moduleIDByKey = idByKey
        keyByModuleID = keyByID

        let ports = snapshot.ports.sorted { $0.n < $1.n }
        self.ports = ports
        portByNumber = Dictionary(ports.map { ($0.n, $0) }, uniquingKeysWith: { first, _ in first })

        var floors = snapshot.site.floors
        let known = Set(floors.flatMap(\.rooms))
        var extra: [String] = []
        let usedRooms = sorted.flatMap { $0.points.map(\.room) } + ports.map(\.room)
        for room in usedRooms where !room.isEmpty && !known.contains(room) && !extra.contains(room) {
            extra.append(room)
        }
        if !extra.isEmpty { floors.append(Floor(name: SiteIndex.otherRoomsFloor, rooms: extra)) }
        self.floors = floors

        let floorByRoom = Dictionary(floors.flatMap { floor in floor.rooms.map { ($0, floor.name) } }, uniquingKeysWith: { first, _ in first })
        var entries: [Entry] = []
        for module in sorted where module.type == .breaker {
            for point in module.points {
                let kind = EntryKind(point.kind)
                let text = [point.room, point.name, floorByRoom[point.room] ?? "", kind.searchWords, module.code, module.label, module.rating]
                entries.append(SiteIndex.entry(room: point.room, name: point.name, kind: kind, feed: .module(module.id), text: text))
            }
        }
        for port in ports where !(port.room.isEmpty && port.jack.isEmpty && port.device.isEmpty) {
            let text = [port.room, port.jack, floorByRoom[port.room] ?? "", EntryKind.data.searchWords, "p\(port.n)", port.device, port.poe ? "poe" : ""]
            entries.append(SiteIndex.entry(room: port.room, name: port.jack.isEmpty ? "Jack" : port.jack, kind: .data, feed: .port(port.n), text: text))
        }
        self.entries = entries
    }

    private static func entry(room: String, name: String, kind: EntryKind, feed: Feed, text: [String]) -> Entry {
        let joined = text.joined(separator: " ")
        let words = FioText.words(joined)
        return Entry(room: room, name: name, kind: kind, feed: feed, haystack: words.joined(separator: " "), words: Set(words))
    }

    static func portNumber(fromKey key: String) -> Int? {
        guard key.count > 1, key.first == "p", let n = Int(key.dropFirst()), n > 0 else { return nil }
        return n
    }

    public var site: Site { snapshot.site }

    public var breakers: [Module] { modules.filter { $0.type == .breaker } }

    public var rcds: [Module] { modules.filter { $0.type == .rcd } }

    public func module(id: String) -> Module? { moduleByID[id] }

    public func module(key: String) -> Module? {
        moduleIDByKey[key.lowercased()].flatMap { moduleByID[$0] }
    }

    public func key(for module: Module) -> String { keyByModuleID[module.id] ?? FioText.slug(module.code) }

    public static func key(forPort n: Int) -> String { "p\(n)" }

    public func slot(of module: Module) -> Int { slotByModuleID[module.id] ?? 1 }

    public func location(of module: Module) -> String { "Row \(module.row), slot \(slot(of: module))" }

    public func rcd(protecting module: Module) -> Module? {
        guard let id = module.rcd, let rcd = moduleByID[id], rcd.type == .rcd else { return nil }
        return rcd
    }

    public func breakers(protectedBy rcd: Module) -> [Module] {
        breakers.filter { $0.rcd == rcd.id }
    }

    public func port(_ n: Int) -> Port? { portByNumber[n] }

    public var portSlots: Int { max(snapshot.site.portCount, ports.last?.n ?? 0) }

    public func floor(of room: String) -> String? {
        floors.first { $0.rooms.contains(room) }?.name
    }

    public var roomsInUse: [String] {
        let used = Set(entries.map(\.room))
        return floors.flatMap(\.rooms).filter { used.contains($0) }
    }

    public func contents(of room: String) -> RoomContents {
        let circuits = breakers.compactMap { module -> RoomContents.Circuit? in
            let points = module.points.filter { $0.room == room }
            return points.isEmpty ? nil : RoomContents.Circuit(module: module, points: points)
        }
        return RoomContents(room: room, floor: floor(of: room), circuits: circuits, ports: ports.filter { $0.room == room })
    }

    public enum Target: Hashable, Sendable {
        case module(Module)
        case port(Int, Port?)
    }

    public func target(forKey key: String) -> Target? {
        let key = key.lowercased()
        if let module = module(key: key) { return .module(module) }
        if let n = SiteIndex.portNumber(fromKey: key), n <= portSlots { return .port(n, port(n)) }
        return nil
    }
}
