import Foundation

extension Site {
    public func ref(ofThing thingID: String) -> SwitchRef? {
        for panel in panels {
            if let sw = panel.switches.first(where: { $0.things.contains { $0.id == thingID } }) {
                return SwitchRef(panelId: panel.id, switchId: sw.id)
            }
        }
        return nil
    }

    public func opsToMove(thingID: String, to target: SwitchRef) -> [SiteOp] {
        guard let source = ref(ofThing: thingID), source != target,
            let thing = sw(source)?.things.first(where: { $0.id == thingID }), let destination = sw(target)
        else { return [] }
        let cleared = opsToClearLabel(of: source, naming: thing)
        if source.panelId == target.panelId {
            let end = destination.things.count
            return [.thingMove(panelId: target.panelId, thingId: thingID, toSwitchId: target.switchId, index: end)]
                + cleared
        }
        return [
            .thingRemove(panelId: source.panelId, switchId: source.switchId, thingId: thingID),
            .thingAdd(panelId: target.panelId, switchId: target.switchId, things: [thing]),
        ] + cleared
    }

    public func opsToRemove(thingID: String) -> [SiteOp] {
        guard let source = ref(ofThing: thingID),
            let thing = sw(source)?.things.first(where: { $0.id == thingID })
        else { return [] }
        return [.thingRemove(panelId: source.panelId, switchId: source.switchId, thingId: thingID)]
            + opsToClearLabel(of: source, naming: thing)
    }

    private func opsToClearLabel(of source: SwitchRef, naming thing: Thing) -> [SiteOp] {
        guard let label = sw(source)?.label, !label.isEmpty,
            FioText.normalize(label) == FioText.normalize(thing.name)
        else { return [] }
        return [.switchUpdate(panelId: source.panelId, switchId: source.switchId, patch: SwitchPatch(label: ""))]
    }
}

extension SiteIndex {
    public func othersToTry(insteadOf sw: Switch, for things: [Thing], limit: Int = 3) -> [Switch] {
        guard let panel = panel(of: sw), let origin = panel.switches.firstIndex(where: { $0.id == sw.id }) else {
            return []
        }
        let rooms = Set(things.compactMap(\.roomId))
        let others = panel.switches.enumerated().filter { $0.element.type == .breaker && $0.offset != origin }
        let sameRoom = others.filter { other in
            other.element.things.contains { thing in thing.roomId.map(rooms.contains) ?? false }
        }
        return (sameRoom.isEmpty ? others : sameRoom)
            .sorted { (abs($0.offset - origin), $0.offset) < (abs($1.offset - origin), $1.offset) }
            .prefix(limit)
            .map(\.element)
    }
}

extension Lookup {
    public static func codes(_ switches: [Switch]) -> String {
        var runs: [[String]] = []
        var last: (prefix: String, n: Int?)?
        for sw in switches {
            let code = Codes.splitCode(sw.code)
            if let last, let n = last.n, last.prefix == code.prefix, code.n == n + 1 {
                runs[runs.count - 1].append(sw.code)
            } else {
                runs.append([sw.code])
            }
            last = code
        }
        return join(runs.flatMap { $0.count > 2 ? ["\($0[0]) to \($0[$0.count - 1])"] : $0 })
    }
}
