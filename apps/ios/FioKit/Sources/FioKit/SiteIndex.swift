import Foundation

public enum Feed: Hashable, Sendable {
    case sw(String)
    case port(cabinetID: String, n: Int)
}

enum EntryKind: String, Hashable, Sendable, CaseIterable {
    case light
    case socket
    case appliance
    case data

    init(_ kind: ThingKind) {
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
    public var roomId: String?
    public var room: String
    public var name: String
    public var feed: Feed
    public var thingID: String?
    let haystack: String
    let words: Set<String>
}

public struct PlacedSwitch: Hashable, Sendable, Identifiable {
    public var sw: Switch
    public var slot: Int
    public var id: String { sw.id }
}

public struct PanelRow: Hashable, Sendable, Identifiable {
    public var number: Int
    public var switches: [PlacedSwitch]
    public var usedSlots: Int
    public var overflow: Bool
    public var id: Int { number }
}

public struct PanelLayout: Hashable, Sendable, Identifiable {
    public var panel: Panel
    public var rows: [PanelRow]
    public var columns: Int
    public var id: String { panel.id }

    public init(_ panel: Panel) {
        self.panel = panel
        rows = (1...max(1, panel.rowCount)).map { number in
            var slot = 1
            var placed: [PlacedSwitch] = []
            for sw in panel.switches where sw.row == number {
                placed.append(PlacedSwitch(sw: sw, slot: slot))
                slot += max(1, sw.slots)
            }
            return PanelRow(number: number, switches: placed, usedSlots: slot - 1, overflow: slot - 1 > panel.slotsPerRow)
        }
        columns = max(panel.slotsPerRow, rows.map(\.usedSlots).max() ?? 0, 1)
    }
}

public struct CabinetPort: Hashable, Sendable, Identifiable {
    public var cabinetID: String
    public var port: Port
    public var id: String { "\(cabinetID)#\(port.n)" }
}

public struct RoomRef: Hashable, Sendable {
    public var room: Room
    public var floor: Floor
}

public struct RoomContents: Hashable, Sendable {
    public struct Breaker: Hashable, Sendable, Identifiable {
        public var sw: Switch
        public var things: [Thing]
        public var id: String { sw.id }
    }

    public var room: Room
    public var floor: Floor?
    public var breakers: [Breaker]
    public var ports: [CabinetPort]

    public var isEmpty: Bool { breakers.isEmpty && ports.isEmpty }
}

public struct SiteIndex: Sendable {
    public let site: Site
    public let layouts: [PanelLayout]
    public let switches: [Switch]
    public let entries: [Entry]

    private let switchByID: [String: Switch]
    private let panelIDBySwitchID: [String: String]
    private let switchIDByKey: [String: String]
    private let keyBySwitchID: [String: String]
    private let roomByID: [String: RoomRef]

    public init(_ site: Site) {
        self.site = site
        layouts = site.panels.map(PanelLayout.init)
        switches = site.panels.flatMap(\.switches)

        switchByID = Dictionary(switches.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
        panelIDBySwitchID = Dictionary(site.panels.flatMap { panel in panel.switches.map { ($0.id, panel.id) } }, uniquingKeysWith: { first, _ in first })

        var codeCounts: [String: Int] = [:]
        for sw in switches { codeCounts[FioText.slug(sw.code), default: 0] += 1 }
        var idByKey: [String: String] = [:]
        var keyByID: [String: String] = [:]
        for sw in switches {
            var key = FioText.slug(sw.code)
            if key.isEmpty || codeCounts[key, default: 0] > 1 || SiteIndex.parsePortKey(key) != nil {
                key = "s-" + FioText.slug(sw.id)
            }
            idByKey[key] = sw.id
            keyByID[sw.id] = key
        }
        switchIDByKey = idByKey
        keyBySwitchID = keyByID

        roomByID = Dictionary(site.floors.flatMap { floor in floor.rooms.map { ($0.id, RoomRef(room: $0, floor: floor)) } }, uniquingKeysWith: { first, _ in first })
        let rooms = roomByID

        var entries: [Entry] = []
        for sw in switches where sw.type == .breaker {
            for thing in sw.things {
                let ref = thing.roomId.flatMap { rooms[$0] }
                let kind = EntryKind(thing.kind)
                let text = [ref?.room.name ?? "", thing.name, ref?.floor.name ?? "", kind.searchWords, sw.code, sw.label, sw.rating]
                entries.append(SiteIndex.entry(roomId: thing.roomId, room: ref?.room.name ?? "", name: thing.name, feed: .sw(sw.id), thingID: thing.id, text: text))
            }
        }
        for cabinet in site.cabinets {
            for port in cabinet.ports.sorted(by: { $0.n < $1.n }) where port.roomId != nil || !port.jack.isEmpty || !port.device.isEmpty {
                let ref = port.roomId.flatMap { rooms[$0] }
                let text = [ref?.room.name ?? "", port.jack, ref?.floor.name ?? "", EntryKind.data.searchWords, "p\(port.n)", port.device, port.poe ? "poe" : ""]
                entries.append(SiteIndex.entry(roomId: port.roomId, room: ref?.room.name ?? "", name: port.jack.isEmpty ? "Jack" : port.jack, feed: .port(cabinetID: cabinet.id, n: port.n), thingID: nil, text: text))
            }
        }
        self.entries = entries
    }

    private static func entry(roomId: String?, room: String, name: String, feed: Feed, thingID: String?, text: [String]) -> Entry {
        let words = FioText.words(text.joined(separator: " "))
        return Entry(roomId: roomId, room: room, name: name, feed: feed, thingID: thingID, haystack: words.joined(separator: " "), words: Set(words))
    }

    static func parsePortKey(_ key: String) -> (cabinetSlug: String?, n: Int)? {
        let parts = key.split(separator: "-", omittingEmptySubsequences: false)
        guard let last = parts.last, last.count > 1, last.first == "p", let n = Int(last.dropFirst()), n > 0 else { return nil }
        let prefix = parts.dropLast().joined(separator: "-")
        return (prefix.isEmpty ? nil : prefix, n)
    }

    public var breakers: [Switch] { switches.filter { $0.type == .breaker } }

    public var rcds: [Switch] { switches.filter { $0.type == .rcd } }

    public var allPorts: [CabinetPort] {
        site.cabinets.flatMap { cabinet in
            cabinet.ports.sorted { $0.n < $1.n }.map { CabinetPort(cabinetID: cabinet.id, port: $0) }
        }
    }

    public func sw(id: String) -> Switch? { switchByID[id] }

    public func sw(key: String) -> Switch? {
        switchIDByKey[key.lowercased()].flatMap { switchByID[$0] }
    }

    public func key(for sw: Switch) -> String { keyBySwitchID[sw.id] ?? "s-" + FioText.slug(sw.id) }

    public func panel(of sw: Switch) -> Panel? {
        panelIDBySwitchID[sw.id].flatMap { id in site.panels.first { $0.id == id } }
    }

    public func location(of sw: Switch) -> String {
        guard let panel = panel(of: sw) else { return "Row \(sw.row)" }
        let words = Position.words(sw, in: panel)
        guard site.panels.count > 1 else { return Position.capitalized(words) }
        return "\(panel.name), \(words)"
    }

    public func rcd(protecting sw: Switch) -> Switch? {
        guard let id = sw.rcdId, let rcd = switchByID[id], rcd.type == .rcd,
              panelIDBySwitchID[id] == panelIDBySwitchID[sw.id] else { return nil }
        return rcd
    }

    public func breakers(protectedBy rcd: Switch) -> [Switch] {
        guard let panel = panel(of: rcd) else { return [] }
        return panel.switches.filter { $0.rcdId == rcd.id }
    }

    public func cabinet(id: String) -> Cabinet? { site.cabinets.first { $0.id == id } }

    public func port(cabinetID: String, n: Int) -> Port? {
        cabinet(id: cabinetID)?.ports.first { $0.n == n }
    }

    public func portSlots(of cabinet: Cabinet) -> Int {
        max(cabinet.portCount, cabinet.ports.map(\.n).max() ?? 0)
    }

    public func key(forPort n: Int, cabinetID: String) -> String {
        if site.cabinets.first?.id == cabinetID { return "p\(n)" }
        return FioText.slug(cabinetID) + "-p\(n)"
    }

    public func room(id: String?) -> RoomRef? { id.flatMap { roomByID[$0] } }

    public func roomName(_ id: String?) -> String? { room(id: id)?.room.name }

    public var roomsInUse: [Room] {
        let used = Set(entries.compactMap(\.roomId))
        return site.floors.flatMap(\.rooms).filter { used.contains($0.id) }
    }

    public func contents(ofRoom id: String) -> RoomContents? {
        guard let ref = roomByID[id] else { return nil }
        let breakers = breakers.compactMap { sw -> RoomContents.Breaker? in
            let things = sw.things.filter { $0.roomId == id }
            return things.isEmpty ? nil : RoomContents.Breaker(sw: sw, things: things)
        }
        return RoomContents(room: ref.room, floor: ref.floor, breakers: breakers, ports: allPorts.filter { $0.port.roomId == id })
    }

    public enum Target: Hashable, Sendable {
        case sw(Switch)
        case port(cabinetID: String, n: Int, Port?)
    }

    public func target(forKey key: String) -> Target? {
        let key = key.lowercased()
        if let sw = sw(key: key) { return .sw(sw) }
        guard let parsed = SiteIndex.parsePortKey(key) else { return nil }
        let cabinet = parsed.cabinetSlug.map { slug in site.cabinets.first { FioText.slug($0.id) == slug } } ?? site.cabinets.first
        guard let cabinet, parsed.n <= portSlots(of: cabinet) else { return nil }
        return .port(cabinetID: cabinet.id, n: parsed.n, port(cabinetID: cabinet.id, n: parsed.n))
    }
}
