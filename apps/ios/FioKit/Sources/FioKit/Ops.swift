import Foundation

public struct PanelPatch: Hashable, Sendable {
    public var name: String?
    public var roomId: String??
    public var rowCount: Int?
    public var slotsPerRow: Int?

    public init(name: String? = nil, roomId: String?? = nil, rowCount: Int? = nil, slotsPerRow: Int? = nil) {
        self.name = name
        self.roomId = roomId
        self.rowCount = rowCount
        self.slotsPerRow = slotsPerRow
    }
}

public struct SwitchPatch: Hashable, Sendable {
    public var code: String?
    public var type: SwitchType?
    public var rating: String?
    public var label: String?
    public var slots: Int?

    public init(code: String? = nil, type: SwitchType? = nil, rating: String? = nil, label: String? = nil, slots: Int? = nil) {
        self.code = code
        self.type = type
        self.rating = rating
        self.label = label
        self.slots = slots
    }
}

public struct ThingPatch: Hashable, Sendable {
    public var name: String?
    public var kind: ThingKind?
    public var roomId: String??

    public init(name: String? = nil, kind: ThingKind? = nil, roomId: String?? = nil) {
        self.name = name
        self.kind = kind
        self.roomId = roomId
    }
}

public enum SiteOp: Hashable, Sendable {
    case siteRename(name: String)
    case floorAdd(floor: Floor, index: Int? = nil)
    case floorRename(floorId: String, name: String)
    case roomAdd(floorId: String, room: Room, index: Int? = nil)
    case roomRemove(roomId: String)
    case panelAdd(panel: Panel, index: Int? = nil)
    case panelUpdate(panelId: String, patch: PanelPatch)
    case switchAdd(panelId: String, switches: [Switch], afterId: String? = nil)
    case switchUpdate(panelId: String, switchId: String, patch: SwitchPatch)
    case switchRemove(panelId: String, switchIds: [String])
    case thingAdd(panelId: String, switchId: String, things: [Thing])
    case thingUpdate(panelId: String, switchId: String, thingId: String, patch: ThingPatch)
    case thingRemove(panelId: String, switchId: String, thingId: String)
    case thingMove(panelId: String, thingId: String, toSwitchId: String, index: Int)

    public var type: String {
        switch self {
        case .siteRename: "site.rename"
        case .floorAdd: "floor.add"
        case .floorRename: "floor.rename"
        case .roomAdd: "room.add"
        case .roomRemove: "room.remove"
        case .panelAdd: "panel.add"
        case .panelUpdate: "panel.update"
        case .switchAdd: "switch.add"
        case .switchUpdate: "switch.update"
        case .switchRemove: "switch.remove"
        case .thingAdd: "thing.add"
        case .thingUpdate: "thing.update"
        case .thingRemove: "thing.remove"
        case .thingMove: "thing.move"
        }
    }
}

struct OpError: Error, Hashable, Sendable, CustomStringConvertible {
    var description: String

    init(_ description: String) {
        self.description = description
    }
}

extension Site {
    public func applying(_ ops: [SiteOp]) throws -> Site {
        var copy = self
        for op in ops { try copy.apply(op) }
        return copy
    }

    public mutating func apply(_ op: SiteOp) throws {
        switch op {
        case .siteRename(let name):
            let trimmed = name.trimmingCharacters(in: .whitespacesAndNewlines)
            if !trimmed.isEmpty { self.name = trimmed }
        case .floorAdd(let floor, let index):
            floors.insert(floor, at: Self.clamp(index, floors.count))
        case .floorRename(let floorId, let name):
            floors[try floorIndex(floorId)].name = name
        case .roomAdd(let floorId, let room, let index):
            let f = try floorIndex(floorId)
            floors[f].rooms.insert(room, at: Self.clamp(index, floors[f].rooms.count))
        case .roomRemove(let roomId):
            let (f, r) = try roomIndex(roomId)
            floors[f].rooms.remove(at: r)
            unlinkRoom(roomId)
        case .panelAdd(let panel, let index):
            panels.insert(panel, at: Self.clamp(index, panels.count))
        case .panelUpdate(let panelId, let patch):
            try updatePanel(panelId, patch)
        case .switchAdd(let panelId, let switches, let afterId):
            try addSwitches(panelId, switches, afterId: afterId)
        case .switchUpdate(let panelId, let switchId, let patch):
            try updateSwitch(panelId, switchId, patch)
        case .switchRemove(let panelId, let switchIds):
            let p = try panelIndex(panelId)
            let ids = Set(switchIds)
            panels[p].switches.removeAll { ids.contains($0.id) }
            for m in panels[p].switches.indices where panels[p].switches[m].rcdId.map(ids.contains) == true {
                panels[p].switches[m].rcdId = nil
            }
        case .thingAdd(let panelId, let switchId, let things):
            let (p, m) = try switchIndex(panelId, switchId)
            for thing in things { try checkRoomRef(thing.roomId) }
            panels[p].switches[m].things.append(contentsOf: things)
        case .thingUpdate(let panelId, let switchId, let thingId, let patch):
            let (p, m) = try switchIndex(panelId, switchId)
            guard let i = panels[p].switches[m].things.firstIndex(where: { $0.id == thingId }) else { throw OpError("Thing \(thingId) not found") }
            if let roomId = patch.roomId { try checkRoomRef(roomId) }
            if let name = patch.name { panels[p].switches[m].things[i].name = name }
            if let kind = patch.kind { panels[p].switches[m].things[i].kind = kind }
            if let roomId = patch.roomId { panels[p].switches[m].things[i].roomId = roomId }
        case .thingRemove(let panelId, let switchId, let thingId):
            let (p, m) = try switchIndex(panelId, switchId)
            panels[p].switches[m].things.removeAll { $0.id == thingId }
        case .thingMove(let panelId, let thingId, let toSwitchId, let index):
            try moveThing(panelId, thingId, toSwitchId, index)
        }
    }

    private static func clamp(_ index: Int?, _ count: Int) -> Int {
        guard let index else { return count }
        return min(max(0, index), count)
    }

    private func floorIndex(_ id: String) throws -> Int {
        guard let i = floors.firstIndex(where: { $0.id == id }) else { throw OpError("Floor \(id) not found") }
        return i
    }

    private func roomIndex(_ id: String) throws -> (Int, Int) {
        for (f, floor) in floors.enumerated() {
            if let r = floor.rooms.firstIndex(where: { $0.id == id }) { return (f, r) }
        }
        throw OpError("Room \(id) not found")
    }

    private func checkRoomRef(_ id: String?) throws {
        guard let id, !id.isEmpty else { return }
        _ = try roomIndex(id)
    }

    private func panelIndex(_ id: String) throws -> Int {
        guard let i = panels.firstIndex(where: { $0.id == id }) else { throw OpError("Panel \(id) not found") }
        return i
    }

    private func switchIndex(_ panelId: String, _ switchId: String) throws -> (Int, Int) {
        let p = try panelIndex(panelId)
        guard let m = panels[p].switches.firstIndex(where: { $0.id == switchId }) else { throw OpError("Switch \(switchId) not found") }
        return (p, m)
    }

    private mutating func unlinkRoom(_ roomId: String) {
        for p in panels.indices {
            if panels[p].roomId == roomId { panels[p].roomId = nil }
            for m in panels[p].switches.indices {
                for i in panels[p].switches[m].things.indices where panels[p].switches[m].things[i].roomId == roomId {
                    panels[p].switches[m].things[i].roomId = nil
                }
            }
        }
        for c in cabinets.indices {
            if cabinets[c].roomId == roomId { cabinets[c].roomId = nil }
            for i in cabinets[c].ports.indices where cabinets[c].ports[i].roomId == roomId {
                cabinets[c].ports[i].roomId = nil
            }
        }
    }

    private mutating func updatePanel(_ panelId: String, _ patch: PanelPatch) throws {
        let p = try panelIndex(panelId)
        if let roomId = patch.roomId { try checkRoomRef(roomId) }
        if let name = patch.name { panels[p].name = name }
        if let roomId = patch.roomId { panels[p].roomId = roomId }
        if let rowCount = patch.rowCount { panels[p].rowCount = rowCount }
        if let slotsPerRow = patch.slotsPerRow { panels[p].slotsPerRow = slotsPerRow }
        for m in panels[p].switches.indices {
            panels[p].switches[m].row = min(panels[p].switches[m].row, panels[p].rowCount)
        }
        panels[p].sortSwitches()
    }

    private mutating func addSwitches(_ panelId: String, _ switches: [Switch], afterId: String?) throws {
        let p = try panelIndex(panelId)
        var existing = Set(panels[p].switches.map(\.id))
        for m in switches {
            guard existing.insert(m.id).inserted else { throw OpError("Switch \(m.id) already exists") }
            panels[p].rowCount = max(panels[p].rowCount, m.row)
        }
        var at = panels[p].switches.count
        if let afterId, !afterId.isEmpty {
            guard let i = panels[p].switches.firstIndex(where: { $0.id == afterId }) else { throw OpError("Switch \(afterId) not found") }
            at = i + 1
        }
        panels[p].switches.insert(contentsOf: switches, at: at)
        panels[p].sortSwitches()
    }

    private mutating func updateSwitch(_ panelId: String, _ switchId: String, _ patch: SwitchPatch) throws {
        let (p, m) = try switchIndex(panelId, switchId)
        if let code = patch.code { panels[p].switches[m].code = code }
        if let rating = patch.rating { panels[p].switches[m].rating = rating }
        if let label = patch.label { panels[p].switches[m].label = label }
        if let slots = patch.slots { panels[p].switches[m].slots = slots }
        if let type = patch.type {
            panels[p].switches[m].type = type
            if type != .rcd {
                for o in panels[p].switches.indices where panels[p].switches[o].rcdId == switchId {
                    panels[p].switches[o].rcdId = nil
                }
            }
        }
        if panels[p].switches[m].type == .rcd || panels[p].switches[m].type == .main {
            panels[p].switches[m].rcdId = nil
        }
    }

    private mutating func moveThing(_ panelId: String, _ thingId: String, _ toSwitchId: String, _ index: Int) throws {
        let p = try panelIndex(panelId)
        guard let from = panels[p].switches.firstIndex(where: { $0.things.contains { $0.id == thingId } }) else {
            throw OpError("Thing \(thingId) not found")
        }
        let (_, to) = try switchIndex(panelId, toSwitchId)
        let i = panels[p].switches[from].things.firstIndex { $0.id == thingId }!
        let thing = panels[p].switches[from].things.remove(at: i)
        panels[p].switches[to].things.insert(thing, at: Self.clamp(index, panels[p].switches[to].things.count))
    }
}

extension Panel {
    mutating func sortSwitches() {
        let order = Dictionary(uniqueKeysWithValues: switches.enumerated().map { ($1.id, $0) })
        switches.sort { a, b in
            a.row != b.row ? a.row < b.row : order[a.id, default: 0] < order[b.id, default: 0]
        }
    }
}
