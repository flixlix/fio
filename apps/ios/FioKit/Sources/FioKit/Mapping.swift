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

    public static func index(of sw: Switch, in panel: Panel) -> Int? {
        panel.switches.filter { $0.row == sw.row }.firstIndex { $0.id == sw.id }.map { $0 + 1 }
    }

    public static func describe(_ sw: Switch, in panel: Panel) -> String {
        let n = index(of: sw, in: panel) ?? 1
        let switchText = "the \(ordinal(n)) switch from the left"
        guard let row = row(sw.row, of: panel.rowCount) else { return capitalized(switchText) + "." }
        return capitalized(row) + ", " + switchText + "."
    }

    public static func short(_ sw: Switch, in panel: Panel) -> String {
        let n = index(of: sw, in: panel) ?? 1
        let switchText = "\(ordinal(n)) from the left"
        guard let row = row(sw.row, of: panel.rowCount) else { return switchText }
        return row + ", " + switchText
    }

    public static func capitalized(_ text: String) -> String {
        text.prefix(1).uppercased() + text.dropFirst()
    }
}

extension SwitchType {
    public var isMappable: Bool { self == .breaker || self == .other }
}

public struct PendingThing: Codable, Hashable, Identifiable, Sendable {
    public var id: String
    public var name: String
    public var kind: ThingKind
    public var roomId: String?

    public init(id: String = FioID.make("thing"), name: String, kind: ThingKind, roomId: String? = nil) {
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

public struct SwitchRef: Hashable, Sendable, Identifiable {
    public var panelId: String
    public var switchId: String
    public var id: String { switchId }

    public init(panelId: String, switchId: String) {
        self.panelId = panelId
        self.switchId = switchId
    }
}

public struct Mapping: Sendable {
    public let site: Site
    public let state: MappingState

    public init(site: Site, state: MappingState) {
        self.site = site
        self.state = state
    }

    public func switches(in panel: Panel) -> [Switch] {
        panel.switches.filter { $0.type.isMappable }
    }

    public var switches: [Switch] { site.panels.flatMap(switches(in:)) }

    public func isMapped(_ sw: Switch) -> Bool {
        !sw.things.isEmpty || state.checked.contains(sw.id)
    }

    public func mappedCount(in panel: Panel? = nil) -> Int {
        (panel.map(switches(in:)) ?? switches).filter(isMapped).count
    }

    public func totalCount(in panel: Panel? = nil) -> Int {
        (panel.map(switches(in:)) ?? switches).count
    }

    public func nextSwitch(in panel: Panel) -> Switch? {
        switches(in: panel).first { !isMapped($0) }
    }

    public func nextSwitch(preferring panelId: String?) -> SwitchRef? {
        let ordered = site.panels.filter { $0.id == panelId } + site.panels.filter { $0.id != panelId }
        for panel in ordered {
            if let sw = nextSwitch(in: panel) { return SwitchRef(panelId: panel.id, switchId: sw.id) }
        }
        return nil
    }

    public func flipOrder(hunch: SwitchRef? = nil) -> [SwitchRef] {
        let all = site.panels.flatMap { panel in panel.switches.map { (panel, $0) } }
        let rest = all.filter { $0.1.id != hunch?.switchId }
        let mappable = rest.filter { $0.1.type.isMappable }
        let unmapped = mappable.filter { !isMapped($0.1) }
        let mapped = mappable.filter { !$0.1.things.isEmpty }
        let empty = mappable.filter { $0.1.things.isEmpty && state.checked.contains($0.1.id) }
        let last = rest.filter { !$0.1.type.isMappable }
        var order = (unmapped + mapped + empty + last).map { SwitchRef(panelId: $0.0.id, switchId: $0.1.id) }
        if let hunch, all.contains(where: { $0.1.id == hunch.switchId }) { order.insert(hunch, at: 0) }
        return order
    }

    public func owner(ofThingNamed name: String) -> (SwitchRef, Thing)? {
        let key = FioText.normalize(name.trimmingCharacters(in: .whitespacesAndNewlines))
        guard !key.isEmpty else { return nil }
        for panel in site.panels {
            for sw in panel.switches {
                if let thing = sw.things.first(where: { FioText.normalize($0.name) == key }) {
                    return (SwitchRef(panelId: panel.id, switchId: sw.id), thing)
                }
            }
        }
        return nil
    }

    public enum Open: Hashable, Sendable {
        case notChecked(SwitchRef, code: String)
        case nothingAttached(SwitchRef, code: String)
        case thingWithoutSwitch(PendingThing)
    }

    public var open: [Open] {
        var items: [Open] = []
        for panel in site.panels {
            for sw in switches(in: panel) where sw.things.isEmpty {
                let ref = SwitchRef(panelId: panel.id, switchId: sw.id)
                items.append(state.checked.contains(sw.id)
                    ? .nothingAttached(ref, code: sw.code)
                    : .notChecked(ref, code: sw.code))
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

    public func switches(inRow row: Int) -> [Switch] {
        panel.switches.filter { $0.row == row }
    }

    public func usedSlots(inRow row: Int) -> Int {
        switches(inRow: row).reduce(0) { $0 + max(1, $1.slots) }
    }

    public func freeSlots(inRow row: Int) -> Int {
        max(0, panel.slotsPerRow - usedSlots(inRow: row))
    }

    public var nextCode: String {
        Codes.nextCode(panel.switches.map(\.code), prefix: letter)
    }

    public func canAdd(_ type: SwitchType, row: Int) -> Bool {
        freeSlots(inRow: row) >= Codes.defaultSlots(type)
    }

    public func make(_ type: SwitchType, row: Int, code: String? = nil) -> Switch {
        Switch(
            id: FioID.make("sw"),
            code: code ?? nextCode,
            type: type,
            rating: Codes.defaultRating(type),
            label: "",
            row: row,
            slots: Codes.defaultSlots(type),
            rcdId: nil,
            things: []
        )
    }

    public func fillRest(row: Int) -> [Switch] {
        let codes = Codes.nextCodes(panel.switches.map(\.code), prefix: letter, count: freeSlots(inRow: row))
        return codes.map { make(.breaker, row: row, code: $0) }
    }

    public func allowedSlots(for sw: Switch) -> ClosedRange<Int> {
        1...max(1, sw.slots + freeSlots(inRow: sw.row))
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

    public func sw(_ ref: SwitchRef) -> Switch? {
        panel(id: ref.panelId)?.switches.first { $0.id == ref.switchId }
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
