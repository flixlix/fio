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
    func attach(_ thing: PendingThing, to ref: ModuleRef) -> Bool {
        let roomId = site.room(id: thing.roomId) == nil ? nil : thing.roomId
        let point = Point(id: thing.id, roomId: roomId, name: thing.name, kind: thing.kind)
        guard perform(.pointAdd(panelId: ref.panelId, moduleId: ref.moduleId, points: [point])) else { return false }
        forget(thing.id)
        return true
    }

    @discardableResult
    func move(pointID: String, from source: ModuleRef, to target: ModuleRef) -> Bool {
        if source.panelId == target.panelId {
            let count = site.module(target)?.points.count ?? 0
            return perform(.pointMove(panelId: target.panelId, pointId: pointID, toModuleId: target.moduleId, index: count))
        }
        guard let point = site.module(source)?.points.first(where: { $0.id == pointID }) else { return false }
        return perform([
            .pointRemove(panelId: source.panelId, moduleId: source.moduleId, pointId: pointID),
            .pointAdd(panelId: target.panelId, moduleId: target.moduleId, points: [point]),
        ])
    }

    func markChecked(_ ref: ModuleRef) {
        updateMapping { state in _ = state.checked.insert(ref.moduleId) }
    }

    func state(of module: Module) -> SwitchState {
        progress.isMapped(module) ? .mapped : .todo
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
    case nextSwitch(ModuleRef?)
    case walk(ModuleRef)
    case name(PendingThing?)
    case flip(PendingThing, hunch: ModuleRef?)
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

    func popTo(where match: (FlowStep) -> Bool) {
        guard let i = path.lastIndex(where: match) else { return }
        path = Array(path.prefix(through: i))
    }
}
