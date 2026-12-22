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
    public var isMappable: Bool { self == .breaker }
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
        !sw.things.isEmpty || sw.saysEmpty || state.checked.contains(sw.id)
    }

    public func mappedCount(in panel: Panel? = nil) -> Int {
        (panel.map(switches(in:)) ?? switches).filter(isMapped).count
    }

    public func totalCount(in panel: Panel? = nil) -> Int {
        (panel.map(switches(in:)) ?? switches).count
    }

    public func nextSwitch(
        preferring panelId: String?, skipping skipped: [String] = [], besides current: String? = nil
    ) -> SwitchRef? {
        let ordered = site.panels.filter { $0.id == panelId } + site.panels.filter { $0.id != panelId }
        let left = ordered.flatMap { panel in
            switches(in: panel)
                .filter { !isMapped($0) && $0.id != current }
                .map { SwitchRef(panelId: panel.id, switchId: $0.id) }
        }
        return left.first { !skipped.contains($0.switchId) }
            ?? skipped.lazy.compactMap { id in left.first { $0.switchId == id } }.first
    }

    public func flipOrder(hunch: SwitchRef? = nil) -> [SwitchRef] {
        let all = site.panels.flatMap { panel in panel.switches.map { (panel, $0) } }
        let rest = all.filter { $0.1.id != hunch?.switchId }
        let mappable = rest.filter { $0.1.type.isMappable }
        let unmapped = mappable.filter { !isMapped($0.1) }
        let mapped = mappable.filter { !$0.1.things.isEmpty }
        let empty = mappable.filter { $0.1.things.isEmpty && isMapped($0.1) }
        let last = rest.filter { $0.1.type == .main || $0.1.type == .rcd }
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
            for sw in switches(in: panel) where sw.things.isEmpty && !sw.isSpare {
                let ref = SwitchRef(panelId: panel.id, switchId: sw.id)
                items.append(
                    isMapped(sw)
                        ? .nothingAttached(ref, code: sw.code)
                        : .notChecked(ref, code: sw.code))
            }
        }
        return items + state.pending.map(Open.thingWithoutSwitch)
    }
}
