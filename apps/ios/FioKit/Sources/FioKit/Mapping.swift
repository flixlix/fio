import Foundation

public enum Position {
    public static func ordinal(_ n: Int) -> String {
        let tens = n % 100
        if (11...13).contains(tens) { return "\(n)th" }
        switch n % 10 {
        case 1: return "\(n)st"
        case 2: return "\(n)nd"
        case 3: return "\(n)rd"
        default: return "\(n)th"
        }
    }

    public static func row(_ number: Int, of count: Int) -> String? {
        switch (count, number) {
        case (...1, _): nil
        case (2, 1), (3, 1): "top row"
        case (2, _): "bottom row"
        case (3, 2): "middle row"
        case (3, _): "bottom row"
        default: "row \(number) of \(count)"
        }
    }

    public static func stepper(_ number: Int, of count: Int) -> String {
        "Row \(number) of \(count)"
    }

    public static func index(of module: Module, in panel: Panel) -> Int? {
        panel.modules.filter { $0.row == module.row }.firstIndex { $0.id == module.id }.map { $0 + 1 }
    }

    public static func describe(_ module: Module, in panel: Panel) -> String {
        let n = index(of: module, in: panel) ?? 1
        let switchText = "the \(ordinal(n)) switch from the left"
        guard let row = row(module.row, of: panel.rowCount) else { return capitalized(switchText) + "." }
        return capitalized(row) + ", " + switchText + "."
    }

    public static func short(_ module: Module, in panel: Panel) -> String {
        let n = index(of: module, in: panel) ?? 1
        let switchText = "\(ordinal(n)) from the left"
        guard let row = row(module.row, of: panel.rowCount) else { return switchText }
        return row + ", " + switchText
    }

    public static func capitalized(_ text: String) -> String {
        text.prefix(1).uppercased() + text.dropFirst()
    }
}

extension ModuleType {
    public var isMappable: Bool { self == .breaker || self == .other }
}

public struct PendingThing: Codable, Hashable, Identifiable, Sendable {
    public var id: String
    public var name: String
    public var kind: PointKind
    public var roomId: String?

    public init(id: String = FioID.make("pt"), name: String, kind: PointKind, roomId: String? = nil) {
        self.id = id
        self.name = name
        self.kind = kind
        self.roomId = roomId
    }
}

public struct MappingState: Codable, Hashable, Sendable {
    public var checked: Set<String>
    public var pending: [PendingThing]

    public init(checked: Set<String> = [], pending: [PendingThing] = []) {
        self.checked = checked
        self.pending = pending
    }
}

public struct ModuleRef: Hashable, Sendable, Identifiable {
    public var panelId: String
    public var moduleId: String
    public var id: String { moduleId }

    public init(panelId: String, moduleId: String) {
        self.panelId = panelId
        self.moduleId = moduleId
    }
}

public struct Mapping: Sendable {
    public let site: Site
    public let state: MappingState

    public init(site: Site, state: MappingState) {
        self.site = site
        self.state = state
    }

    public func switches(in panel: Panel) -> [Module] {
        panel.modules.filter { $0.type.isMappable }
    }

    public var switches: [Module] { site.panels.flatMap(switches(in:)) }

    public func isMapped(_ module: Module) -> Bool {
        !module.points.isEmpty || state.checked.contains(module.id)
    }

    public func mappedCount(in panel: Panel? = nil) -> Int {
        (panel.map(switches(in:)) ?? switches).filter(isMapped).count
    }

    public func totalCount(in panel: Panel? = nil) -> Int {
        (panel.map(switches(in:)) ?? switches).count
    }

    public func nextSwitch(in panel: Panel) -> Module? {
        switches(in: panel).first { !isMapped($0) }
    }

    public func nextSwitch(preferring panelId: String?) -> ModuleRef? {
        let ordered = site.panels.filter { $0.id == panelId } + site.panels.filter { $0.id != panelId }
        for panel in ordered {
            if let module = nextSwitch(in: panel) { return ModuleRef(panelId: panel.id, moduleId: module.id) }
        }
        return nil
    }

    public func flipOrder(hunch: ModuleRef? = nil) -> [ModuleRef] {
        let all = site.panels.flatMap { panel in panel.modules.map { (panel, $0) } }
        let rest = all.filter { $0.1.id != hunch?.moduleId }
        let mappable = rest.filter { $0.1.type.isMappable }
        let unmapped = mappable.filter { !isMapped($0.1) }
        let mapped = mappable.filter { !$0.1.points.isEmpty }
        let empty = mappable.filter { $0.1.points.isEmpty && state.checked.contains($0.1.id) }
        let last = rest.filter { !$0.1.type.isMappable }
        var order = (unmapped + mapped + empty + last).map { ModuleRef(panelId: $0.0.id, moduleId: $0.1.id) }
        if let hunch, all.contains(where: { $0.1.id == hunch.moduleId }) { order.insert(hunch, at: 0) }
        return order
    }

    public func owner(ofPointNamed name: String) -> (ModuleRef, Point)? {
        let key = FioText.normalize(name.trimmingCharacters(in: .whitespacesAndNewlines))
        guard !key.isEmpty else { return nil }
        for panel in site.panels {
            for module in panel.modules {
                if let point = module.points.first(where: { FioText.normalize($0.name) == key }) {
                    return (ModuleRef(panelId: panel.id, moduleId: module.id), point)
                }
            }
        }
        return nil
    }

    public enum Open: Hashable, Sendable {
        case notChecked(ModuleRef, code: String)
        case nothingAttached(ModuleRef, code: String)
        case thingWithoutSwitch(PendingThing)
    }

    public var open: [Open] {
        var items: [Open] = []
        for panel in site.panels {
            for module in switches(in: panel) where module.points.isEmpty {
                let ref = ModuleRef(panelId: panel.id, moduleId: module.id)
                items.append(state.checked.contains(module.id)
                    ? .nothingAttached(ref, code: module.code)
                    : .notChecked(ref, code: module.code))
            }
        }
        return items + state.pending.map(Open.thingWithoutSwitch)
    }
}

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

    public func lastRowWithRoom() -> Int? {
        (1...max(1, panel.rowCount)).first { freeUnits(inRow: $0) > 0 }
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
    public static func matches(_ query: String, in names: [String], excluding: [String] = [], limit: Int = 5) -> [String] {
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
