import Foundation

public struct LabelCell: Hashable, Sendable {
    public var switchId: String?
    public var code: String
    public var text: String
    public var widthMillimetres: Double
}

public struct LabelStrip: Hashable, Sendable, Identifiable {
    public var panelId: String
    public var panelName: String
    public var row: Int
    public var part: Int
    public var parts: Int
    public var cells: [LabelCell]

    public var id: String { "\(panelId)-\(row)-\(part)" }
    public var widthMillimetres: Double { cells.reduce(0) { $0 + $1.widthMillimetres } }
}

public struct LabelSheet: Sendable {
    public static let stripHeightMillimetres = 14.0
    static let printableWidthMillimetres = 270.0
    private static let rounding = 0.01

    public let site: Site
    public let strips: [LabelStrip]

    public init(site: Site) {
        self.site = site
        strips = site.panels.flatMap(LabelSheet.strips(for:))
    }

    public static func text(for sw: Switch) -> String {
        if !sw.label.isEmpty { return sw.label }
        switch sw.type {
        case .breaker: return Lookup.feeds(sw, limit: 2)
        case .rcd, .main: return sw.type.label
        case .other: return ""
        }
    }

    static func strips(for panel: Panel) -> [LabelStrip] {
        PanelLayout(panel).rows.filter { !$0.switches.isEmpty }.flatMap { row -> [LabelStrip] in
            let parts = split(cells(of: row, in: panel))
            return parts.enumerated().map { part, cells in
                LabelStrip(
                    panelId: panel.id, panelName: panel.name, row: row.number, part: part + 1, parts: parts.count,
                    cells: cells)
            }
        }
    }

    private static func cells(of row: PanelRow, in panel: Panel) -> [LabelCell] {
        func blank(_ slots: Int) -> LabelCell {
            LabelCell(code: "", text: "", widthMillimetres: Double(slots) * panel.slotWidth)
        }
        let cells = row.switches.map(\.sw).flatMap { sw in
            let cell = LabelCell(
                switchId: sw.id, code: sw.code, text: text(for: sw),
                widthMillimetres: Double(max(1, sw.slots)) * panel.slotWidth)
            return sw.emptyBefore > 0 ? [blank(sw.emptyBefore), cell] : [cell]
        }
        let free = panel.slotsPerRow - row.usedSlots
        let rowWidth = Double(panel.slotsPerRow) * panel.slotWidth
        guard free > 0, rowWidth <= printableWidthMillimetres + rounding else { return cells }
        return cells + [blank(free)]
    }

    private static func split(_ cells: [LabelCell]) -> [[LabelCell]] {
        var parts: [[LabelCell]] = []
        var current: [LabelCell] = []
        var used = 0.0
        for cell in cells {
            if used + cell.widthMillimetres > printableWidthMillimetres + rounding, !current.isEmpty {
                parts.append(current)
                current = []
                used = 0
            }
            current.append(cell)
            used += cell.widthMillimetres
        }
        if !current.isEmpty { parts.append(current) }
        return parts
    }

    public var unnamedCodes: [String] {
        site.panels.flatMap(\.switches)
            .filter { site.mapsThings($0) && $0.label.isEmpty && $0.things.isEmpty }
            .map(\.code)
    }

    public func strips(inPanel panelId: String, row: Int) -> [LabelStrip] {
        strips.filter { $0.panelId == panelId && $0.row == row }
    }
}

extension SwitchType {
    var label: String {
        switch self {
        case .breaker: "Breaker"
        case .rcd: "RCD"
        case .main: "Main switch"
        case .other: ""
        }
    }
}
