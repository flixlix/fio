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
