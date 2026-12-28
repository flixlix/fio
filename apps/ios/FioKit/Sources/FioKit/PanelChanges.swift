import Foundation

extension Panel {
    public func opsToTakeOut(_ sw: Switch) -> [SiteOp] {
        let remove = SiteOp.switchRemove(panelId: id, switchIds: [sw.id])
        let row = switches.filter { $0.row == sw.row }
        guard let index = row.firstIndex(where: { $0.id == sw.id }), index + 1 < row.count else { return [remove] }
        let next = row[index + 1]
        let gap = next.emptyBefore + sw.emptyBefore + max(1, sw.slots)
        return [.switchUpdate(panelId: id, switchId: next.id, patch: SwitchPatch(gap: gap)), remove]
    }

    public func opsToAdd(_ new: Switch, nextTo sw: Switch?, before: Bool = false) -> [SiteOp] {
        let row = switches.filter { $0.row == new.row }
        let index = row.firstIndex { $0.id == sw?.id }.map { before ? $0 : $0 + 1 } ?? row.count
        var ops: [SiteOp] = [
            .switchAdd(panelId: id, switches: [new]),
            .switchMove(panelId: id, switchId: new.id, row: new.row, index: index),
        ]
        guard index < row.count, row[index].emptyBefore > 0 else { return ops }
        let left = max(0, row[index].emptyBefore - max(1, new.slots))
        ops.append(.switchUpdate(panelId: id, switchId: row[index].id, patch: SwitchPatch(gap: before ? 0 : left)))
        if before { ops.append(.switchUpdate(panelId: id, switchId: new.id, patch: SwitchPatch(gap: left))) }
        return ops
    }

    public func hasRoom(nextTo sw: Switch, before: Bool) -> Bool {
        let row = switches.filter { $0.row == sw.row }
        if row.slotsUsed < slotsPerRow { return true }
        guard let index = row.firstIndex(where: { $0.id == sw.id }) else { return false }
        let pushed = before ? index : index + 1
        return row.indices.contains(pushed) && row[pushed].emptyBefore > 0
    }

    public func opsToCountCodes(letter: String) -> [SiteOp] {
        switches.enumerated().compactMap { index, sw in
            let code = "\(letter)\(index + 1)"
            guard sw.code != code else { return nil }
            return .switchUpdate(panelId: id, switchId: sw.id, patch: SwitchPatch(code: code))
        }
    }

    public var allowedRows: ClosedRange<Int> {
        let filled = max(1, switches.map(\.row).max() ?? 1)
        return filled...max(12, rowCount, filled)
    }

    public var allowedSlotsPerRow: ClosedRange<Int> {
        let fullest = PanelLayout(self).rows.map(\.usedSlots).max() ?? 0
        return min(slotsPerRow, max(4, fullest))...max(24, slotsPerRow)
    }
}
