import Foundation

public enum Feed: Hashable, Sendable {
    case module(String)
    case port(cabinetID: String, n: Int)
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
    public var roomId: String?
    public var room: String
    public var name: String
    public var kind: EntryKind
    public var feed: Feed
    public var pointID: String?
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
    public var usedUnits: Int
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
            var placed: [PlacedModule] = []
            for module in panel.modules where module.row == number {
                placed.append(PlacedModule(module: module, slot: slot))
                slot += max(1, module.units)
            }
            return PanelRow(number: number, modules: placed, usedUnits: slot - 1, overflow: slot - 1 > panel.unitsPerRow)
        }
        columns = max(panel.unitsPerRow, rows.map(\.usedUnits).max() ?? 0, 1)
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
    public struct Circuit: Hashable, Sendable, Identifiable {
        public var module: Module
        public var points: [Point]
        public var id: String { module.id }
    }

    public var room: Room
    public var floor: Floor?
    public var circuits: [Circuit]
    public var ports: [CabinetPort]

    public var isEmpty: Bool { circuits.isEmpty && ports.isEmpty }
}

public struct SiteIndex: Sendable {
    public let site: Site
    public let layouts: [PanelLayout]
    public let modules: [Module]
    public let entries: [Entry]

    private let moduleByID: [String: Module]
    private let panelIDByModuleID: [String: String]
    private let slotByModuleID: [String: Int]
    private let moduleIDByKey: [String: String]
    private let keyByModuleID: [String: String]
    private let roomByID: [String: RoomRef]

    public init(_ site: Site) {
        self.site = site
        layouts = site.panels.map(PanelLayout.init)
        modules = site.panels.flatMap(\.modules)

        moduleByID = Dictionary(modules.map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first })
        panelIDByModuleID = Dictionary(site.panels.flatMap { panel in panel.modules.map { ($0.id, panel.id) } }, uniquingKeysWith: { first, _ in first })
        slotByModuleID = Dictionary(layouts.flatMap { $0.rows.flatMap { $0.modules.map { ($0.module.id, $0.slot) } } }, uniquingKeysWith: { first, _ in first })

        var codeCounts: [String: Int] = [:]
        for module in modules { codeCounts[FioText.slug(module.code), default: 0] += 1 }
        var idByKey: [String: String] = [:]
        var keyByID: [String: String] = [:]
        for module in modules {
            var key = FioText.slug(module.code)
            if key.isEmpty || codeCounts[key, default: 0] > 1 || SiteIndex.parsePortKey(key) != nil {
                key = "m-" + FioText.slug(module.id)
            }
            idByKey[key] = module.id
            keyByID[module.id] = key
        }
        moduleIDByKey = idByKey
        keyByModuleID = keyByID

        roomByID = Dictionary(site.floors.flatMap { floor in floor.rooms.map { ($0.id, RoomRef(room: $0, floor: floor)) } }, uniquingKeysWith: { first, _ in first })
        let rooms = roomByID

        var entries: [Entry] = []
        for module in modules where module.type == .breaker {
            for point in module.points {
                let ref = point.roomId.flatMap { rooms[$0] }
                let kind = EntryKind(point.kind)
                let text = [ref?.room.name ?? "", point.name, ref?.floor.name ?? "", kind.searchWords, module.code, module.label, module.rating]
                entries.append(SiteIndex.entry(roomId: point.roomId, room: ref?.room.name ?? "", name: point.name, kind: kind, feed: .module(module.id), pointID: point.id, text: text))
            }
        }
        for cabinet in site.cabinets {
            for port in cabinet.ports.sorted(by: { $0.n < $1.n }) where port.roomId != nil || !port.jack.isEmpty || !port.device.isEmpty {
                let ref = port.roomId.flatMap { rooms[$0] }
                let text = [ref?.room.name ?? "", port.jack, ref?.floor.name ?? "", EntryKind.data.searchWords, "p\(port.n)", port.device, port.poe ? "poe" : ""]
                entries.append(SiteIndex.entry(roomId: port.roomId, room: ref?.room.name ?? "", name: port.jack.isEmpty ? "Jack" : port.jack, kind: .data, feed: .port(cabinetID: cabinet.id, n: port.n), pointID: nil, text: text))
            }
        }
        self.entries = entries
    }

    private static func entry(roomId: String?, room: String, name: String, kind: EntryKind, feed: Feed, pointID: String?, text: [String]) -> Entry {
        let words = FioText.words(text.joined(separator: " "))
        return Entry(roomId: roomId, room: room, name: name, kind: kind, feed: feed, pointID: pointID, haystack: words.joined(separator: " "), words: Set(words))
    }

    static func parsePortKey(_ key: String) -> (cabinetSlug: String?, n: Int)? {
        let parts = key.split(separator: "-", omittingEmptySubsequences: false)
        guard let last = parts.last, last.count > 1, last.first == "p", let n = Int(last.dropFirst()), n > 0 else { return nil }
        let prefix = parts.dropLast().joined(separator: "-")
        return (prefix.isEmpty ? nil : prefix, n)
    }

    public var breakers: [Module] { modules.filter { $0.type == .breaker } }

    public var rcds: [Module] { modules.filter { $0.type == .rcd } }

    public var allPorts: [CabinetPort] {
        site.cabinets.flatMap { cabinet in
            cabinet.ports.sorted { $0.n < $1.n }.map { CabinetPort(cabinetID: cabinet.id, port: $0) }
        }
    }

    public func module(id: String) -> Module? { moduleByID[id] }

    public func module(key: String) -> Module? {
        moduleIDByKey[key.lowercased()].flatMap { moduleByID[$0] }
    }

    public func key(for module: Module) -> String { keyByModuleID[module.id] ?? "m-" + FioText.slug(module.id) }

    public func panel(of module: Module) -> Panel? {
        panelIDByModuleID[module.id].flatMap { id in site.panels.first { $0.id == id } }
    }

    public func layout(of module: Module) -> PanelLayout? {
        panelIDByModuleID[module.id].flatMap { id in layouts.first { $0.id == id } }
    }

    public func slot(of module: Module) -> Int { slotByModuleID[module.id] ?? 1 }

    public func location(of module: Module) -> String {
        guard let panel = panel(of: module) else { return "Row \(module.row)" }
        let words = Position.words(module, in: panel)
        guard site.panels.count > 1 else { return Position.capitalized(words) }
        return "\(panel.name), \(words)"
    }

    public func rcd(protecting module: Module) -> Module? {
        guard let id = module.rcdId, let rcd = moduleByID[id], rcd.type == .rcd,
              panelIDByModuleID[id] == panelIDByModuleID[module.id] else { return nil }
        return rcd
    }

    public func breakers(protectedBy rcd: Module) -> [Module] {
        guard let panel = panel(of: rcd) else { return [] }
        return panel.modules.filter { $0.rcdId == rcd.id }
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
        let circuits = breakers.compactMap { module -> RoomContents.Circuit? in
            let points = module.points.filter { $0.roomId == id }
            return points.isEmpty ? nil : RoomContents.Circuit(module: module, points: points)
        }
        return RoomContents(room: ref.room, floor: ref.floor, circuits: circuits, ports: allPorts.filter { $0.port.roomId == id })
    }

    public enum Target: Hashable, Sendable {
        case module(Module)
        case port(cabinetID: String, n: Int, Port?)
    }

    public func target(forKey key: String) -> Target? {
        let key = key.lowercased()
        if let module = module(key: key) { return .module(module) }
        guard let parsed = SiteIndex.parsePortKey(key) else { return nil }
        let cabinet = parsed.cabinetSlug.map { slug in site.cabinets.first { FioText.slug($0.id) == slug } } ?? site.cabinets.first
        guard let cabinet, parsed.n <= portSlots(of: cabinet) else { return nil }
        return .port(cabinetID: cabinet.id, n: parsed.n, port(cabinetID: cabinet.id, n: parsed.n))
    }
}
