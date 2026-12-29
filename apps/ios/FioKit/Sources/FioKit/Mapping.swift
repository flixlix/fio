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
    public var feedsOthers: Set<String>
    public var last: SwitchRef?

    public init(
        checked: Set<String> = [], pending: [PendingThing] = [], feedsOthers: Set<String> = [], last: SwitchRef? = nil
    ) {
        self.checked = checked
        self.pending = pending
        self.feedsOthers = feedsOthers
        self.last = last
    }

    public init(from decoder: any Decoder) throws {
        let values = try decoder.container(keyedBy: CodingKeys.self)
        checked = try values.decode(Set<String>.self, forKey: .checked)
        pending = try values.decode([PendingThing].self, forKey: .pending)
        feedsOthers = try values.decodeIfPresent(Set<String>.self, forKey: .feedsOthers) ?? []
        last = try values.decodeIfPresent(SwitchRef.self, forKey: .last)
    }
}

public struct SwitchRef: Codable, Hashable, Sendable, Identifiable {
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
        Set(panel.switches.map(\.row)).sorted().flatMap { row in panel.switches.filter { $0.row == row } }
    }

    public var switches: [Switch] { site.panels.flatMap(switches(in:)) }

    public func needsTrying(_ sw: Switch) -> Bool { asksToBeTried(sw) && !wasTried(sw) }

    private func asksToBeTried(_ sw: Switch) -> Bool { site.mapsThings(sw) && !sw.isSpare }

    private func wasTried(_ sw: Switch) -> Bool {
        !sw.things.isEmpty || sw.isNothingFound || state.checked.contains(sw.id) || state.feedsOthers.contains(sw.id)
    }

    public func tally(in panel: Panel? = nil) -> MappingProgress {
        let asked = (panel.map(switches(in:)) ?? switches).filter(asksToBeTried)
        return MappingProgress(
            labelled: asked.filter { !$0.panelWords.isEmpty }.count, tried: asked.filter(wasTried).count,
            total: asked.count)
    }

    public func nextSwitch(
        after last: SwitchRef?, besides current: String? = nil
    ) -> SwitchRef? {
        let ordered =
            site.panels.filter { $0.id == last?.panelId } + site.panels.filter { $0.id != last?.panelId }
        let left = ordered.flatMap { panel in
            let all = switches(in: panel)
            let here = all.firstIndex { $0.id == last?.switchId } ?? 0
            return (all[here...] + all[..<here])
                .filter { needsTrying($0) && $0.id != current }
                .map { SwitchRef(panelId: panel.id, switchId: $0.id) }
        }
        return left.first
    }

    public func goesBack(to next: SwitchRef, from last: SwitchRef?) -> Bool {
        guard let last, last.panelId == next.panelId, let panel = site.panel(id: next.panelId) else { return false }
        let ids = switches(in: panel).map(\.id)
        guard let from = ids.firstIndex(of: last.switchId), let to = ids.firstIndex(of: next.switchId) else {
            return false
        }
        return to < from
    }

    public func flipOrder(hunch: SwitchRef? = nil) -> [SwitchRef] {
        let all = site.panels.flatMap { panel in switches(in: panel).map { (panel, $0) } }
        let rest = all.filter { $0.1.id != hunch?.switchId }
        let single = rest.filter { !cutsOthers($0.1) && $0.1.slots <= 1 }
        let untried = single.filter { needsTrying($0.1) }
        let mapped = single.filter { !$0.1.things.isEmpty }
        let empty = single.filter { $0.1.things.isEmpty && !needsTrying($0.1) }
        let wide = rest.filter { !cutsOthers($0.1) && $0.1.slots > 1 }
        let byWidth = Set(wide.map(\.1.slots)).sorted().flatMap { slots in wide.filter { $0.1.slots == slots } }
        let cutting = rest.filter { cutsOthers($0.1) }
        let last = cutting.filter { $0.1.type != .main } + cutting.filter { $0.1.type == .main }
        var order = (untried + mapped + empty + byWidth + last).map {
            SwitchRef(panelId: $0.0.id, switchId: $0.1.id)
        }
        if let hunch, all.contains(where: { $0.1.id == hunch.switchId }) { order.insert(hunch, at: 0) }
        return order
    }

    private func cutsOthers(_ sw: Switch) -> Bool {
        sw.type == .main || sw.type == .rcd || state.feedsOthers.contains(sw.id) || site.feedsSwitches(sw)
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
        case notTried(SwitchRef, code: String)
        case nothingAttached(SwitchRef, code: String)
        case thingWithoutSwitch(PendingThing)
    }

    public var open: [Open] {
        var items: [Open] = []
        for panel in site.panels {
            for sw in switches(in: panel)
            where sw.things.isEmpty && asksToBeTried(sw)
                && !state.feedsOthers.contains(sw.id)
            {
                let ref = SwitchRef(panelId: panel.id, switchId: sw.id)
                items.append(
                    needsTrying(sw)
                        ? .notTried(ref, code: sw.code)
                        : .nothingAttached(ref, code: sw.code))
            }
        }
        return items + state.pending.map(Open.thingWithoutSwitch)
    }
}
