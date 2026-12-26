import Foundation

extension Switch {
    static let nothingFoundLabel = "Nothing found"
    static let spareLabel = "Spare"

    public var isNothingFound: Bool { things.isEmpty && isLabelled(Switch.nothingFoundLabel) }

    public var isSpare: Bool { things.isEmpty && isLabelled(Switch.spareLabel) }

    var saysEmpty: Bool { isLabelled(Switch.nothingFoundLabel) || isLabelled(Switch.spareLabel) }

    public var panelWords: String { saysEmpty ? "" : label }

    private func isLabelled(_ text: String) -> Bool { FioText.normalize(label) == FioText.normalize(text) }

    func labelNames(_ thing: Thing) -> Bool {
        !label.isEmpty && FioText.normalize(thing.name).contains(FioText.normalize(label))
    }
}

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
        let cleared = opsToClearLabel(leaving: source, thing) + opsToClearLabel(arrivingAt: target)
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
            + opsToClearLabel(leaving: source, thing)
    }

    public func opsToAdd(_ thing: Thing, to target: SwitchRef) -> [SiteOp] {
        [.thingAdd(panelId: target.panelId, switchId: target.switchId, things: [thing])]
            + opsToClearLabel(arrivingAt: target)
    }

    public func opsToMarkNothingFound(_ ref: SwitchRef) -> [SiteOp] {
        guard let sw = sw(ref), sw.things.isEmpty, sw.label.isEmpty else { return [] }
        return [setLabel(Switch.nothingFoundLabel, of: ref)]
    }

    public func opsToWrite(panelWords words: String, on ref: SwitchRef) -> [SiteOp] {
        let words = words.trimmingCharacters(in: .whitespacesAndNewlines)
        guard let sw = sw(ref), sw.panelWords != words else { return [] }
        return [setLabel(words, of: ref)]
    }

    private func opsToClearLabel(leaving source: SwitchRef, _ thing: Thing) -> [SiteOp] {
        sw(source)?.labelNames(thing) == true ? [setLabel("", of: source)] : []
    }

    private func opsToClearLabel(arrivingAt target: SwitchRef) -> [SiteOp] {
        guard let sw = sw(target) else { return [] }
        let namesItsOnlyThing = sw.things.count == 1 && sw.labelNames(sw.things[0])
        return sw.saysEmpty || namesItsOnlyThing ? [setLabel("", of: target)] : []
    }

    private func setLabel(_ label: String, of ref: SwitchRef) -> SiteOp {
        .switchUpdate(panelId: ref.panelId, switchId: ref.switchId, patch: SwitchPatch(label: label))
    }
}

extension SiteIndex {
    public func othersToTry(insteadOf sw: Switch, for things: [Thing], limit: Int = 3) -> [Switch] {
        guard let panel = panel(of: sw), let origin = panel.switches.firstIndex(where: { $0.id == sw.id }) else {
            return []
        }
        let rooms = Set(things.compactMap(\.roomId))
        let others = panel.switches.enumerated().filter { mapsThings($0.element) && $0.offset != origin }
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
        for sw in switches.sorted(by: { Codes.compareCodes($0.code, $1.code) == .orderedAscending }) {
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

extension Site {
    public func mainSwitch(besides ref: SwitchRef) -> Switch? {
        panel(id: ref.panelId)?.switches.first { $0.type == .main && $0.id != ref.switchId }
    }

    public func roomNamed(in text: String) -> Room? {
        let words = FioText.words(text)
        let named = floors.flatMap(\.rooms).filter { room in
            let name = FioText.words(room.name)
            return !name.isEmpty && words.count >= name.count
                && (0...words.count - name.count).contains { Array(words[$0..<$0 + name.count]) == name }
        }
        return named.max { FioText.words($0.name).count < FioText.words($1.name).count }
    }
}
