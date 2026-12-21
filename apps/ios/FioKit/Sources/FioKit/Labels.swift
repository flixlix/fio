import Foundation

public struct LabelCell: Hashable, Sendable {
    public var moduleId: String
    public var code: String
    public var text: String
    public var units: Int
    public var isLong: Bool

    public var widthMillimetres: Double { Double(units) * LabelSheet.unitMillimetres }
}

public struct LabelStrip: Hashable, Sendable, Identifiable {
    public var panelId: String
    public var panelName: String
    public var row: Int
    public var part: Int
    public var cells: [LabelCell]

    public var id: String { "\(panelId)-\(row)-\(part)" }
    public var widthMillimetres: Double { cells.reduce(0) { $0 + $1.widthMillimetres } }
}

public struct LabelSheet: Sendable {
    public static let unitMillimetres = 17.5
    public static let stripHeightMillimetres = 14.0
    public static let printableWidthMillimetres = 270.0
    public static let charactersPerUnit = 12

    public let site: Site
    public let strips: [LabelStrip]

    public init(site: Site) {
        self.site = site
        strips = site.panels.flatMap(LabelSheet.strips(for:))
    }

    public static func text(for module: Module) -> String {
        if !module.label.isEmpty { return module.label }
        switch module.type {
        case .breaker: return Lookup.feeds(module, limit: 2)
        case .rcd, .main: return module.type.label
        case .other: return ""
        }
    }

    static func strips(for panel: Panel) -> [LabelStrip] {
        let rows = (1...max(1, panel.rowCount)).map { row in panel.modules.filter { $0.row == row } }
        return rows.enumerated().flatMap { offset, modules -> [LabelStrip] in
            let cells = modules.map { module in
                let text = text(for: module)
                let units = max(1, module.units)
                return LabelCell(
                    moduleId: module.id, code: module.code, text: text, units: units,
                    isLong: text.count > charactersPerUnit * units)
            }
            return split(cells).enumerated().map { part, cells in
                LabelStrip(panelId: panel.id, panelName: panel.name, row: offset + 1, part: part + 1, cells: cells)
            }
        }
    }

    static func split(_ cells: [LabelCell]) -> [[LabelCell]] {
        var parts: [[LabelCell]] = []
        var current: [LabelCell] = []
        var used = 0.0
        for cell in cells {
            if used + cell.widthMillimetres > printableWidthMillimetres, !current.isEmpty {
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

    public var cells: [LabelCell] { strips.flatMap(\.cells) }

    public var longCodes: [String] { cells.filter(\.isLong).map(\.code) }

    public var unnamedCodes: [String] {
        site.panels.flatMap(\.modules).filter { $0.type == .breaker && $0.label.isEmpty && $0.points.isEmpty }.map(
            \.code)
    }

    public func strips(inPanel panelId: String, row: Int) -> [LabelStrip] {
        strips.filter { $0.panelId == panelId && $0.row == row }
    }
}

extension ModuleType {
    var label: String {
        switch self {
        case .breaker: "Breaker"
        case .rcd: "RCD"
        case .main: "Main switch"
        case .other: ""
        }
    }
}
