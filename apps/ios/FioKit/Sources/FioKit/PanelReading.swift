import Foundation

public enum ReadingDoubt: String, Codable, Hashable, Sendable {
    case width
    case label
}

public struct PanelReading: Codable, Hashable, Sendable {
    public struct SwitchReading: Codable, Hashable, Sendable {
        public var slots: Int
        public var gap: Int
        public var type: SwitchType
        public var rating: String
        public var label: String
        public var unsure: [ReadingDoubt]
        public var left: Double
        public var right: Double
    }

    public struct Row: Codable, Hashable, Sendable {
        public var left: Double
        public var top: Double
        public var right: Double
        public var bottom: Double
        public var switches: [SwitchReading]
    }

    public var slotsPerRow: Int
    public var rows: [Row]
}

public struct ReadSwitch: Hashable, Sendable {
    public var doubts: Set<ReadingDoubt>
    public var left: Double
    public var right: Double
}

public struct ReadPanel: Hashable, Sendable {
    public var ops: [SiteOp]
    public var switches: [String: ReadSwitch]
}

extension PanelReading {
    public func filling(_ panel: Panel, letter: String) -> ReadPanel {
        var added: [Switch] = []
        var notes: [String: ReadSwitch] = [:]
        for (index, row) in rows.enumerated() {
            for found in row.switches {
                let sw = Switch(
                    id: FioID.make("sw"), code: "\(letter)\(added.count + 1)", type: found.type,
                    rating: found.rating, label: found.label, row: index + 1, slots: found.slots,
                    gap: found.gap > 0 ? found.gap : nil, feederId: nil, things: [])
                added.append(sw)
                notes[sw.id] = ReadSwitch(doubts: Set(found.unsure), left: found.left, right: found.right)
            }
        }
        let size = PanelPatch(rowCount: rows.count, slotsPerRow: slotsPerRow)
        return ReadPanel(
            ops: [
                .switchRemove(panelId: panel.id, switchIds: panel.switches.map(\.id)),
                .panelUpdate(panelId: panel.id, patch: size),
                .switchAdd(panelId: panel.id, switches: added),
            ],
            switches: notes)
    }
}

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
        let old = switches.filter { $0.row == new.row }
        var row = old
        var added = new
        let index = old.firstIndex { $0.id == sw?.id }.map { before ? $0 : $0 + 1 } ?? old.count
        if index < old.count {
            let left = max(0, old[index].emptyBefore - max(1, new.slots))
            added.gap = before && left > 0 ? left : nil
            row[index].gap = before || left == 0 ? nil : left
        }
        row.insert(added, at: index)
        return [
            .switchRemove(panelId: id, switchIds: old.map(\.id)),
            .switchAdd(panelId: id, switches: row, afterId: switches.last { $0.row < new.row }?.id),
        ]
    }

    public func opsToCountCodes(letter: String) -> [SiteOp] {
        switches.enumerated().compactMap { index, sw in
            let code = "\(letter)\(index + 1)"
            guard sw.code != code else { return nil }
            return .switchUpdate(panelId: id, switchId: sw.id, patch: SwitchPatch(code: code))
        }
    }
}
