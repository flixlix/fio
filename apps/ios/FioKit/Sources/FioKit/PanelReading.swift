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
