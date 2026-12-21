import FioKit
import Foundation
import Observation

@MainActor
@Observable
final class SiteEditor {
    private(set) var site: Site
    private(set) var mapping: MappingState
    private(set) var isDraft: Bool
    var problem: String?

    private let model: AppModel
    @ObservationIgnored private var saving: Task<Void, Never>?

    init(model: AppModel, site: Site, isDraft: Bool) {
        self.model = model
        self.site = site
        self.isDraft = isDraft
        mapping = model.mappingState(for: site.id)
    }

    var progress: Mapping { Mapping(site: site, state: mapping) }

    @discardableResult
    func perform(_ ops: [SiteOp]) -> Bool {
        do {
            site = try site.applying(ops)
        } catch {
            problem = String(describing: error)
            return false
        }
        if !isDraft { save() }
        return true
    }

    @discardableResult
    func perform(_ op: SiteOp) -> Bool {
        perform([op])
    }

    func commit() {
        isDraft = false
        save()
    }

    func updateMapping(_ change: (inout MappingState) -> Void) {
        change(&mapping)
        model.setMappingState(mapping, for: site.id)
    }

    @discardableResult
    func addRoom(named name: String, toFloor floorID: String? = nil) -> String? {
        var ops: [SiteOp] = []
        var target = floorID ?? site.floors.first?.id
        if target == nil {
            let floor = Floor(id: FioID.make("floor"), name: "Ground floor", rooms: [])
            ops.append(.floorAdd(floor: floor))
            target = floor.id
        }
        guard let target else { return nil }
        let room = Room(id: FioID.make("room"), name: name)
        ops.append(.roomAdd(floorId: target, room: room))
        return perform(ops) ? room.id : nil
    }

    func ensureFloor() {
        guard site.floors.isEmpty else { return }
        perform(.floorAdd(floor: Floor(id: FioID.make("floor"), name: "Ground floor", rooms: [])))
    }

    func pending(_ id: String) -> PendingThing? {
        mapping.pending.first { $0.id == id }
    }

    func remember(_ thing: PendingThing) {
        updateMapping { state in
            if let i = state.pending.firstIndex(where: { $0.id == thing.id }) {
                state.pending[i] = thing
            } else {
                state.pending.append(thing)
            }
        }
    }

    func forget(_ thingID: String) {
        updateMapping { state in state.pending.removeAll { thing in thing.id == thingID } }
    }

    @discardableResult
    func attach(_ thing: PendingThing, to ref: SwitchRef) -> Bool {
        let roomId = site.room(id: thing.roomId) == nil ? nil : thing.roomId
        let thing = Thing(id: thing.id, roomId: roomId, name: thing.name, kind: thing.kind)
        guard perform(.thingAdd(panelId: ref.panelId, switchId: ref.switchId, things: [thing])) else { return false }
        forget(thing.id)
        return true
    }

    @discardableResult
    func move(thingID: String, from source: SwitchRef, to target: SwitchRef) -> Bool {
        if source.panelId == target.panelId {
            let count = site.sw(target)?.things.count ?? 0
            return perform(
                .thingMove(panelId: target.panelId, thingId: thingID, toSwitchId: target.switchId, index: count))
        }
        guard let thing = site.sw(source)?.things.first(where: { $0.id == thingID }) else { return false }
        return perform([
            .thingRemove(panelId: source.panelId, switchId: source.switchId, thingId: thingID),
            .thingAdd(panelId: target.panelId, switchId: target.switchId, things: [thing]),
        ])
    }

    func markChecked(_ ref: SwitchRef) {
        updateMapping { state in _ = state.checked.insert(ref.switchId) }
    }

    func state(of sw: Switch) -> SwitchState {
        progress.isMapped(sw) ? .mapped : .todo
    }

    private func save() {
        let snapshot = site
        let previous = saving
        let model = model
        saving = Task {
            await previous?.value
            await model.store(snapshot)
        }
    }
}

enum FlowStep: Hashable {
    case size(panelID: String)
    case fill(panelID: String, row: Int)
    case rooms
    case choose
    case nextSwitch(SwitchRef?)
    case walk(SwitchRef)
    case name(PendingThing?)
    case flip(PendingThing, hunch: SwitchRef?)
    case review
}

@MainActor
@Observable
final class FlowNavigator {
    var path: [FlowStep] = []

    func push(_ step: FlowStep) {
        path.append(step)
    }

    func pop() {
        if !path.isEmpty { path.removeLast() }
    }

    func replaceTop(with step: FlowStep) {
        if !path.isEmpty { path.removeLast() }
        path.append(step)
    }
}
