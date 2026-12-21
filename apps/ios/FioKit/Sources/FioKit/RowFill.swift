import Foundation

public struct RowFill: Sendable {
    public let panel: Panel
    public let letter: String

    public init(panel: Panel, letter: String) {
        self.panel = panel
        self.letter = letter
    }

    public func modules(inRow row: Int) -> [Module] {
        panel.modules.filter { $0.row == row }
    }

    public func usedUnits(inRow row: Int) -> Int {
        modules(inRow: row).reduce(0) { $0 + max(1, $1.units) }
    }

    public func freeUnits(inRow row: Int) -> Int {
        max(0, panel.unitsPerRow - usedUnits(inRow: row))
    }

    public var nextCode: String {
        Codes.nextCode(panel.modules.map(\.code), prefix: letter)
    }

    public func canAdd(_ type: ModuleType, row: Int) -> Bool {
        freeUnits(inRow: row) >= Codes.defaultUnits(type)
    }

    public func make(_ type: ModuleType, row: Int, code: String? = nil) -> Module {
        Module(
            id: FioID.make("mod"),
            code: code ?? nextCode,
            type: type,
            rating: Codes.defaultRating(type),
            label: "",
            row: row,
            units: Codes.defaultUnits(type),
            rcdId: nil,
            points: []
        )
    }

    public func fillRest(row: Int) -> [Module] {
        let codes = Codes.nextCodes(panel.modules.map(\.code), prefix: letter, count: freeUnits(inRow: row))
        return codes.map { make(.breaker, row: row, code: $0) }
    }

    public func allowedUnits(for module: Module) -> ClosedRange<Int> {
        1...max(1, module.units + freeUnits(inRow: module.row))
    }
}

extension Site {
    public static func new(name: String, now: Date = Date()) -> Site {
        Site(
            id: FioID.make("site"),
            name: name,
            updatedAt: now.formatted(Date.ISO8601FormatStyle(includingFractionalSeconds: true)),
            floors: [Floor(id: FioID.make("floor"), name: "Ground floor", rooms: [])],
            panels: [],
            cabinets: []
        )
    }

    public func letter(ofPanel id: String) -> String {
        Codes.panelLetter(at: panels.firstIndex { $0.id == id } ?? panels.count)
    }

    public var roomNames: [String] {
        var seen = Set<String>()
        return floors.flatMap(\.rooms).map(\.name).filter { seen.insert(FioText.normalize($0)).inserted }
    }

    public func room(id: String?) -> Room? {
        guard let id else { return nil }
        return floors.flatMap(\.rooms).first { $0.id == id }
    }

    public func panel(id: String) -> Panel? {
        panels.first { $0.id == id }
    }

    public func module(_ ref: ModuleRef) -> Module? {
        panel(id: ref.panelId)?.modules.first { $0.id == ref.moduleId }
    }
}

public enum Suggest {
    public static func matches(_ query: String, in names: [String], excluding: [String] = [], limit: Int = 5)
        -> [String]
    {
        let q = FioText.normalize(query.trimmingCharacters(in: .whitespacesAndNewlines))
        let skip = Set(excluding.map(FioText.normalize))
        let pool = names.filter { !skip.contains(FioText.normalize($0)) }
        guard !q.isEmpty else { return Array(pool.prefix(limit)) }
        let hits = pool.filter { FioText.normalize($0).contains(q) }
        let starts = hits.filter { FioText.normalize($0).hasPrefix(q) }
        let others = hits.filter { !FioText.normalize($0).hasPrefix(q) }
        return Array((starts + others).prefix(limit))
    }

    public static func isExact(_ query: String, in names: [String]) -> Bool {
        let q = FioText.normalize(query.trimmingCharacters(in: .whitespacesAndNewlines))
        return names.contains { FioText.normalize($0) == q }
    }
}
