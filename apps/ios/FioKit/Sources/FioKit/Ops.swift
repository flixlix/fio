import Foundation

public struct PanelPatch: Hashable, Sendable {
    public var name: String?
    public var roomId: String??
    public var rowCount: Int?
    public var unitsPerRow: Int?

    public init(name: String? = nil, roomId: String?? = nil, rowCount: Int? = nil, unitsPerRow: Int? = nil) {
        self.name = name
        self.roomId = roomId
        self.rowCount = rowCount
        self.unitsPerRow = unitsPerRow
    }
}

public struct ModulePatch: Hashable, Sendable {
    public var code: String?
    public var type: ModuleType?
    public var rating: String?
    public var label: String?
    public var units: Int?

    public init(
        code: String? = nil, type: ModuleType? = nil, rating: String? = nil, label: String? = nil, units: Int? = nil
    ) {
        self.code = code
        self.type = type
        self.rating = rating
        self.label = label
        self.units = units
    }
}

public struct PointPatch: Hashable, Sendable {
    public var name: String?
    public var kind: PointKind?
    public var roomId: String??

    public init(name: String? = nil, kind: PointKind? = nil, roomId: String?? = nil) {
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
    case moduleAdd(panelId: String, modules: [Module], afterId: String? = nil)
    case moduleUpdate(panelId: String, moduleId: String, patch: ModulePatch)
    case moduleRemove(panelId: String, moduleIds: [String])
    case pointAdd(panelId: String, moduleId: String, points: [Point])
    case pointUpdate(panelId: String, moduleId: String, pointId: String, patch: PointPatch)
    case pointRemove(panelId: String, moduleId: String, pointId: String)
    case pointMove(panelId: String, pointId: String, toModuleId: String, index: Int)

    public var type: String {
        switch self {
        case .siteRename: "site.rename"
        case .floorAdd: "floor.add"
        case .floorRename: "floor.rename"
        case .roomAdd: "room.add"
        case .roomRemove: "room.remove"
        case .panelAdd: "panel.add"
        case .panelUpdate: "panel.update"
        case .moduleAdd: "module.add"
        case .moduleUpdate: "module.update"
        case .moduleRemove: "module.remove"
        case .pointAdd: "point.add"
        case .pointUpdate: "point.update"
        case .pointRemove: "point.remove"
        case .pointMove: "point.move"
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
        case .moduleAdd(let panelId, let modules, let afterId):
            try addModules(panelId, modules, afterId: afterId)
        case .moduleUpdate(let panelId, let moduleId, let patch):
            try updateModule(panelId, moduleId, patch)
        case .moduleRemove(let panelId, let moduleIds):
            let p = try panelIndex(panelId)
            let ids = Set(moduleIds)
            panels[p].modules.removeAll { ids.contains($0.id) }
            for m in panels[p].modules.indices where panels[p].modules[m].rcdId.map(ids.contains) == true {
                panels[p].modules[m].rcdId = nil
            }
        case .pointAdd(let panelId, let moduleId, let points):
            let (p, m) = try moduleIndex(panelId, moduleId)
            for point in points { try checkRoomRef(point.roomId) }
            panels[p].modules[m].points.append(contentsOf: points)
        case .pointUpdate(let panelId, let moduleId, let pointId, let patch):
            let (p, m) = try moduleIndex(panelId, moduleId)
            guard let i = panels[p].modules[m].points.firstIndex(where: { $0.id == pointId }) else {
                throw OpError("Point \(pointId) not found")
            }
            if let roomId = patch.roomId { try checkRoomRef(roomId) }
            if let name = patch.name { panels[p].modules[m].points[i].name = name }
            if let kind = patch.kind { panels[p].modules[m].points[i].kind = kind }
            if let roomId = patch.roomId { panels[p].modules[m].points[i].roomId = roomId }
        case .pointRemove(let panelId, let moduleId, let pointId):
            let (p, m) = try moduleIndex(panelId, moduleId)
            panels[p].modules[m].points.removeAll { $0.id == pointId }
        case .pointMove(let panelId, let pointId, let toModuleId, let index):
            try movePoint(panelId, pointId, toModuleId, index)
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

    private func moduleIndex(_ panelId: String, _ moduleId: String) throws -> (Int, Int) {
        let p = try panelIndex(panelId)
        guard let m = panels[p].modules.firstIndex(where: { $0.id == moduleId }) else {
            throw OpError("Module \(moduleId) not found")
        }
        return (p, m)
    }

    private mutating func unlinkRoom(_ roomId: String) {
        for p in panels.indices {
            if panels[p].roomId == roomId { panels[p].roomId = nil }
            for m in panels[p].modules.indices {
                for i in panels[p].modules[m].points.indices where panels[p].modules[m].points[i].roomId == roomId {
                    panels[p].modules[m].points[i].roomId = nil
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
        if let unitsPerRow = patch.unitsPerRow { panels[p].unitsPerRow = unitsPerRow }
        for m in panels[p].modules.indices {
            panels[p].modules[m].row = min(panels[p].modules[m].row, panels[p].rowCount)
        }
        panels[p].sortModules()
    }

    private mutating func addModules(_ panelId: String, _ modules: [Module], afterId: String?) throws {
        let p = try panelIndex(panelId)
        var existing = Set(panels[p].modules.map(\.id))
        for m in modules {
            guard existing.insert(m.id).inserted else { throw OpError("Module \(m.id) already exists") }
            panels[p].rowCount = max(panels[p].rowCount, m.row)
        }
        var at = panels[p].modules.count
        if let afterId, !afterId.isEmpty {
            guard let i = panels[p].modules.firstIndex(where: { $0.id == afterId }) else {
                throw OpError("Module \(afterId) not found")
            }
            at = i + 1
        }
        panels[p].modules.insert(contentsOf: modules, at: at)
        panels[p].sortModules()
    }

    private mutating func updateModule(_ panelId: String, _ moduleId: String, _ patch: ModulePatch) throws {
        let (p, m) = try moduleIndex(panelId, moduleId)
        if let code = patch.code { panels[p].modules[m].code = code }
        if let rating = patch.rating { panels[p].modules[m].rating = rating }
        if let label = patch.label { panels[p].modules[m].label = label }
        if let units = patch.units { panels[p].modules[m].units = units }
        if let type = patch.type {
            panels[p].modules[m].type = type
            if type != .rcd {
                for o in panels[p].modules.indices where panels[p].modules[o].rcdId == moduleId {
                    panels[p].modules[o].rcdId = nil
                }
            }
        }
        if panels[p].modules[m].type == .rcd || panels[p].modules[m].type == .main {
            panels[p].modules[m].rcdId = nil
        }
    }

    private mutating func movePoint(_ panelId: String, _ pointId: String, _ toModuleId: String, _ index: Int) throws {
        let p = try panelIndex(panelId)
        guard let from = panels[p].modules.firstIndex(where: { $0.points.contains { $0.id == pointId } }) else {
            throw OpError("Point \(pointId) not found")
        }
        let (_, to) = try moduleIndex(panelId, toModuleId)
        let i = panels[p].modules[from].points.firstIndex { $0.id == pointId }!
        let point = panels[p].modules[from].points.remove(at: i)
        panels[p].modules[to].points.insert(point, at: Self.clamp(index, panels[p].modules[to].points.count))
    }
}

extension Panel {
    mutating func sortModules() {
        let order = Dictionary(uniqueKeysWithValues: modules.enumerated().map { ($1.id, $0) })
        modules.sort { a, b in
            a.row != b.row ? a.row < b.row : order[a.id, default: 0] < order[b.id, default: 0]
        }
    }
}
