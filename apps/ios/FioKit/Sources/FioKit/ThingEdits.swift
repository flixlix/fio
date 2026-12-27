import Foundation

public struct ThingEdits: Hashable, Sendable {
    static let longestName = 80

    public var name: String
    public var kind: ThingKind
    public private(set) var room: Room?

    private var newRoomFloorID: String?
    private let site: Site
    private let thing: Thing

    public init(_ thing: Thing, in site: Site) {
        self.site = site
        self.thing = thing
        name = thing.name
        kind = thing.kind
        room = site.room(id: thing.roomId)
    }

    public var canSave: Bool { !newName.isEmpty }

    public mutating func put(inRoom id: String?) { room = site.room(id: id) }

    public mutating func put(inNewRoom name: String) {
        newRoomFloorID = site.floors.first { $0.rooms.contains { $0.id == room?.id } }?.id ?? newRoomFloorID
        room = Room(id: FioID.make("room"), name: name)
    }

    public var ops: [SiteOp] {
        guard canSave, let ref = site.ref(ofThing: thing.id) else { return [] }
        let moves = room?.id != site.room(id: thing.roomId)?.id
        let patch = ThingPatch(
            name: newName == thing.name ? nil : newName, kind: kind == thing.kind ? nil : kind,
            roomId: moves ? .some(room?.id) : nil)
        guard patch != ThingPatch() else { return [] }
        let isNew = room.map { site.room(id: $0.id) == nil } ?? false
        let addRoom = isNew ? room.map { site.opsToAdd($0, toFloor: newRoomFloorID) } ?? [] : []
        return addRoom
            + [.thingUpdate(panelId: ref.panelId, switchId: ref.switchId, thingId: thing.id, patch: patch)]
    }

    private var newName: String {
        String(name.trimmingCharacters(in: .whitespacesAndNewlines).prefix(Self.longestName))
            .trimmingCharacters(in: .whitespaces)
    }
}

extension Site {
    public func opsToAdd(_ room: Room, toFloor floorID: String? = nil) -> [SiteOp] {
        if let floorID = floorID ?? floors.first?.id { return [.roomAdd(floorId: floorID, room: room)] }
        let floor = Floor(id: FioID.make("floor"), name: "Ground floor", rooms: [])
        return [.floorAdd(floor: floor), .roomAdd(floorId: floor.id, room: room)]
    }
}
