import Foundation

public struct SwitchMove: Hashable, Sendable {
    public private(set) var preview: Panel

    private let panel: Panel
    private let id: String
    private var earlier: [Panel] = []

    public init(_ sw: Switch, in panel: Panel) {
        self.panel = panel
        id = sw.id
        preview = panel
    }

    public var moved: Switch? { preview.switches.first { $0.id == id } }
    public var canUndo: Bool { !earlier.isEmpty }

    public func canPut(row: Int, slot: Int) -> Bool { start(row: row, slot: slot) != nil }

    public mutating func put(row: Int, slot: Int) {
        guard let start = start(row: row, slot: slot) else { return }
        let placed = preview.placed.map { item in
            guard item.sw.id == id else { return item }
            var sw = item.sw
            sw.row = row
            return PlacedSwitch(sw: sw, slot: start)
        }
        step(to: preview.arranged(placed))
    }

    public func canTrade(with other: Switch) -> Bool { trading(with: other) != nil }

    public mutating func trade(with other: Switch) {
        guard let traded = trading(with: other) else { return }
        step(to: traded)
    }

    public mutating func undo() {
        if let last = earlier.popLast() { preview = last }
    }

    public var ops: [SiteOp] {
        var now = panel
        var ops: [SiteOp] = []
        for row in Set(preview.switches.map(\.row)).sorted() {
            for (index, sw) in preview.switches(inRow: row).enumerated() {
                let there = now.switches(inRow: row)
                guard !there.indices.contains(index) || there[index].id != sw.id else { continue }
                now.moveSwitch(sw.id, toRow: row, at: index)
                ops.append(.switchMove(panelId: panel.id, switchId: sw.id, row: row, index: index))
            }
        }
        let gaps = Dictionary(uniqueKeysWithValues: now.switches.map { ($0.id, $0.emptyBefore) })
        return ops
            + preview.switches.filter { gaps[$0.id] != $0.emptyBefore }.map {
                .switchUpdate(panelId: panel.id, switchId: $0.id, patch: SwitchPatch(gap: $0.emptyBefore))
            }
    }

    private mutating func step(to next: Panel) {
        earlier.append(preview)
        preview = next
    }

    private func start(row: Int, slot: Int) -> Int? {
        guard let moved, (1...max(1, preview.rowCount)).contains(row) else { return nil }
        let others = preview.placed.filter { $0.sw.row == row && $0.sw.id != id }
        let before = others.last { $0.slot <= slot }?.end ?? 0
        let after = others.first { $0.slot > slot }?.slot ?? preview.slotsPerRow + 1
        guard slot > before, slot < after, after - before > moved.width else { return nil }
        let start = min(slot, after - moved.width)
        let own = preview.placed.first { $0.sw.id == id }
        return own?.sw.row == row && own?.slot == start ? nil : start
    }

    private func trading(with other: Switch) -> Panel? {
        var switches = preview.switches
        guard other.id != id, let a = switches.firstIndex(where: { $0.id == id }),
            let b = switches.firstIndex(where: { $0.id == other.id })
        else { return nil }
        let (first, second) = (switches[a], switches[b])
        switches[a] = second.taking(placeOf: first)
        switches[b] = first.taking(placeOf: second)
        if first.row != second.row {
            switches.widen(after: a, by: second.width - first.width)
            switches.widen(after: b, by: first.width - second.width)
        }
        var traded = preview
        traded.switches = switches
        let fits = [first.row, second.row].allSatisfy { row in
            traded.switches(inRow: row).slotsUsed
                <= max(preview.slotsPerRow, preview.switches(inRow: row).slotsUsed)
        }
        return fits ? traded : nil
    }
}

extension Switch {
    fileprivate var width: Int { max(1, slots) }

    fileprivate func taking(placeOf other: Switch) -> Switch {
        var sw = self
        sw.row = other.row
        sw.gap = other.gap
        return sw
    }
}

extension PlacedSwitch {
    fileprivate var end: Int { slot + sw.width - 1 }
}

extension [Switch] {
    fileprivate mutating func widen(after index: Int, by extra: Int) {
        var extra = extra
        let row = indices.filter { self[$0].row == self[index].row }
        for next in row.filter({ $0 > index }) where extra != 0 { narrowGap(before: next, by: &extra) }
        for previous in row.filter({ $0 <= index }).reversed() where extra > 0 {
            narrowGap(before: previous, by: &extra)
        }
    }

    private mutating func narrowGap(before index: Int, by extra: inout Int) {
        let gap = self[index].emptyBefore
        let left = Swift.max(0, gap - extra)
        extra -= gap - left
        if left != gap { self[index].gap = left > 0 ? left : nil }
    }
}

extension Panel {
    fileprivate var placed: [PlacedSwitch] { PanelLayout(self).rows.flatMap(\.switches) }

    fileprivate func switches(inRow row: Int) -> [Switch] { switches.filter { $0.row == row } }

    fileprivate func arranged(_ placed: [PlacedSwitch]) -> Panel {
        var panel = self
        var ends: [Int: Int] = [:]
        panel.switches = placed.sorted { ($0.sw.row, $0.slot) < ($1.sw.row, $1.slot) }.map { item in
            var sw = item.sw
            let gap = item.slot - 1 - ends[sw.row, default: 0]
            sw.gap = gap > 0 ? gap : nil
            ends[sw.row] = item.end
            return sw
        }
        return panel
    }
}
