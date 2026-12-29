import Foundation

extension SwitchType {
    public var name: String {
        switch self {
        case .main: "Main switch"
        case .rcd: "RCD"
        case .breaker, .other: ""
        }
    }
}

extension SiteIndex {
    public func title(of sw: Switch) -> String {
        [sw.label, sw.type.name].first { !$0.isEmpty } ?? "Switch \(sw.code)"
    }

    public func name(of sw: Switch) -> String {
        [sw.label, sw.type.name, feeds(sw)].first { !$0.isEmpty } ?? "No label"
    }

    public func turnsOff(_ sw: Switch, tried: Bool = false) -> String {
        if sw.type == .main { return "Everything on this panel" }
        if !sw.things.isEmpty { return Lookup.things(sw) }
        guard mapsThings(sw) else { return "" }
        if sw.isSpare { return "Nothing" }
        return tried || sw.isNothingFound || sw.label.isEmpty ? "Nobody knows yet" : "Nobody has tried it yet"
    }

    public func connected(to sw: Switch) -> Set<String> {
        var found = Set(feeders(of: sw).map(\.id))
        var next = switches(fedBy: sw)
        while let fed = next.popLast() {
            if fed.id != sw.id, found.insert(fed.id).inserted { next += switches(fedBy: fed) }
        }
        return found
    }
}
