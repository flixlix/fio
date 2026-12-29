import Foundation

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
        case .electricianSet(let phone):
            let trimmed = phone.trimmingCharacters(in: .whitespacesAndNewlines)
            electricianPhone = trimmed.isEmpty ? nil : trimmed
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
        case .panelRemove(let panelId):
            let panel = panels.remove(at: try panelIndex(panelId))
            releaseFed(by: Set(panel.switches.map(\.id)))
        case .switchAdd(let panelId, let switches, let afterId):
            try addSwitches(panelId, switches, afterId: afterId)
        case .switchUpdate(let panelId, let switchId, let patch):
            try updateSwitch(panelId, switchId, patch)
        case .switchRemove(let panelId, let switchIds):
            let p = try panelIndex(panelId)
            let ids = Set(switchIds)
            panels[p].switches.removeAll { ids.contains($0.id) }
            releaseFed(by: ids)
        case .switchMove(let panelId, let switchId, let row, let index):
            let (p, _) = try switchIndex(panelId, switchId)
            panels[p].moveSwitch(switchId, toRow: max(1, row), at: index)
        case .rcdAssign(let panelId, let feederId, let switchIds):
            try assignFeeder(feederId, panelId: panelId, switchIds: switchIds)
        case .thingAdd(let panelId, let switchId, let things):
            let (p, m) = try switchIndex(panelId, switchId)
            for thing in things { try checkRoomRef(thing.roomId) }
            panels[p].switches[m].things.append(contentsOf: things)
        case .thingUpdate(let panelId, let switchId, let thingId, let patch):
            let (p, m) = try switchIndex(panelId, switchId)
            guard let i = panels[p].switches[m].things.firstIndex(where: { $0.id == thingId }) else {
                throw OpError("Thing \(thingId) not found")
            }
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

    func switchIndex(_ panelId: String, _ switchId: String) throws -> (Int, Int) {
        let p = try panelIndex(panelId)
        guard let m = panels[p].switches.firstIndex(where: { $0.id == switchId }) else {
            throw OpError("Switch \(switchId) not found")
        }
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
    }

    private mutating func updatePanel(_ panelId: String, _ patch: PanelPatch) throws {
        let p = try panelIndex(panelId)
        if let roomId = patch.roomId { try checkRoomRef(roomId) }
        if let name = patch.name { panels[p].name = name }
        if let roomId = patch.roomId { panels[p].roomId = roomId }
        if let rowCount = patch.rowCount { panels[p].rowCount = rowCount }
        if let slotsPerRow = patch.slotsPerRow { panels[p].slotsPerRow = slotsPerRow }
        if let slotWidthMm = patch.slotWidthMm { panels[p].slotWidthMm = slotWidthMm }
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
            guard let i = panels[p].switches.firstIndex(where: { $0.id == afterId }) else {
                throw OpError("Switch \(afterId) not found")
            }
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
        if let gap = patch.gap { panels[p].switches[m].gap = gap > 0 ? gap : nil }
        if let type = patch.type { panels[p].switches[m].type = type }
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
    mutating func moveSwitch(_ id: String, toRow row: Int, at index: Int) {
        guard let from = switches.firstIndex(where: { $0.id == id }) else { return }
        var sw = switches.remove(at: from)
        sw.row = row
        sw.gap = nil
        rowCount = max(rowCount, row)
        let inRow = switches.indices.filter { switches[$0].row == row }
        let end = inRow.last.map { $0 + 1 } ?? switches.firstIndex { $0.row > row } ?? switches.count
        let place = max(0, index)
        switches.insert(sw, at: place < inRow.count ? inRow[place] : end)
        sortSwitches()
    }

    mutating func sortSwitches() {
        let order = Dictionary(uniqueKeysWithValues: switches.enumerated().map { ($1.id, $0) })
        switches.sort { a, b in
            a.row != b.row ? a.row < b.row : order[a.id, default: 0] < order[b.id, default: 0]
        }
    }
}
