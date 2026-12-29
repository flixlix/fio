import Foundation

public struct PanelPatch: Hashable, Sendable {
    public var name: String?
    public var roomId: String??
    public var rowCount: Int?
    public var slotsPerRow: Int?
    public var slotWidthMm: Double??

    public init(
        name: String? = nil, roomId: String?? = nil, rowCount: Int? = nil, slotsPerRow: Int? = nil,
        slotWidthMm: Double?? = nil
    ) {
        self.name = name
        self.roomId = roomId
        self.rowCount = rowCount
        self.slotsPerRow = slotsPerRow
        self.slotWidthMm = slotWidthMm
    }
}

public struct SwitchPatch: Hashable, Sendable {
    public var code: String?
    public var type: SwitchType?
    public var rating: String?
    public var label: String?
    public var slots: Int?
    public var gap: Int?

    public init(
        code: String? = nil, type: SwitchType? = nil, rating: String? = nil, label: String? = nil, slots: Int? = nil,
        gap: Int? = nil
    ) {
        self.code = code
        self.type = type
        self.rating = rating
        self.label = label
        self.slots = slots
        self.gap = gap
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
    case electricianSet(phone: String)
    case floorAdd(floor: Floor, index: Int? = nil)
    case floorRename(floorId: String, name: String)
    case roomAdd(floorId: String, room: Room, index: Int? = nil)
    case roomRemove(roomId: String)
    case panelAdd(panel: Panel, index: Int? = nil)
    case panelUpdate(panelId: String, patch: PanelPatch)
    case panelRemove(panelId: String)
    case switchAdd(panelId: String, switches: [Switch], afterId: String? = nil)
    case switchUpdate(panelId: String, switchId: String, patch: SwitchPatch)
    case switchRemove(panelId: String, switchIds: [String])
    case switchMove(panelId: String, switchId: String, row: Int, index: Int)
    case rcdAssign(panelId: String, feederId: String?, switchIds: [String])
    case thingAdd(panelId: String, switchId: String, things: [Thing])
    case thingUpdate(panelId: String, switchId: String, thingId: String, patch: ThingPatch)
    case thingRemove(panelId: String, switchId: String, thingId: String)
    case thingMove(panelId: String, thingId: String, toSwitchId: String, index: Int)

    public var type: String {
        switch self {
        case .siteRename: "site.rename"
        case .electricianSet: "electrician.set"
        case .floorAdd: "floor.add"
        case .floorRename: "floor.rename"
        case .roomAdd: "room.add"
        case .roomRemove: "room.remove"
        case .panelAdd: "panel.add"
        case .panelUpdate: "panel.update"
        case .panelRemove: "panel.remove"
        case .switchAdd: "switch.add"
        case .switchUpdate: "switch.update"
        case .switchRemove: "switch.remove"
        case .switchMove: "switch.move"
        case .rcdAssign: "rcd.assign"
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
