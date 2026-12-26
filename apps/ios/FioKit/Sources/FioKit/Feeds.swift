import Foundation

extension Switch {
    var explainsItself: Bool { type == .main || (type == .other && !label.isEmpty) }
}

extension Site {
    private var allSwitches: [Switch] { panels.flatMap(\.switches) }

    var feederIDs: [String: String] {
        Dictionary(
            allSwitches.compactMap { sw in sw.feederId.map { (sw.id, $0) } }, uniquingKeysWith: { first, _ in first })
    }

    static func chain(above id: String, in feeders: [String: String]) -> [String] {
        var chain: [String] = []
        var at = feeders[id]
        while let next = at, !chain.contains(next) {
            chain.append(next)
            at = feeders[next]
        }
        return chain
    }

    mutating func assignFeeder(_ feederId: String?, panelId: String, switchIds: [String]) throws {
        for id in switchIds {
            let (p, m) = try switchIndex(panelId, id)
            if let feederId {
                guard let feeder = allSwitches.first(where: { $0.id == feederId }) else {
                    throw OpError("Switch \(feederId) not found")
                }
                let code = panels[p].switches[m].code
                if feederId == id { throw OpError("\(code) can't feed itself") }
                if Site.chain(above: feederId, in: feederIDs).contains(id) {
                    throw OpError("\(code) already feeds \(feeder.code)")
                }
            }
            panels[p].switches[m].feederId = feederId
        }
    }

    mutating func releaseFed(by ids: Set<String>) {
        for p in panels.indices {
            for m in panels[p].switches.indices where panels[p].switches[m].feederId.map(ids.contains) == true {
                panels[p].switches[m].feederId = nil
            }
        }
    }

    public func mapsThings(_ sw: Switch) -> Bool {
        !sw.things.isEmpty || (!sw.explainsItself && !feedsSwitches(sw))
    }

    func feedsSwitches(_ sw: Switch) -> Bool {
        allSwitches.contains { $0.feederId == sw.id }
    }

    public func opsToFeed(from feederId: String?, _ switchIds: [String]) -> [SiteOp] {
        let feeders = feederIDs
        let moved = switchIds.filter { $0 != feederId && feeders[$0] != feederId }
        guard let feederId else { return assignOps(nil, moved) }
        let top = Site.chain(above: feederId, in: feeders).last { moved.contains($0) }
        let makeWay = top.map { assignOps(feeders[$0], [feederId]) } ?? []
        return makeWay + assignOps(feederId, moved)
    }

    public func opsToSetFed(by feederId: String, _ switchIds: Set<String>) -> [SiteOp] {
        let fed = allSwitches.filter { $0.feederId == feederId }.map(\.id)
        let added = allSwitches.map(\.id).filter { switchIds.contains($0) && !fed.contains($0) }
        return opsToFeed(from: nil, fed.filter { !switchIds.contains($0) }) + opsToFeed(from: feederId, added)
    }

    private func assignOps(_ feederId: String?, _ switchIds: [String]) -> [SiteOp] {
        panels.compactMap { panel in
            let ids = panel.switches.map(\.id).filter(switchIds.contains)
            return ids.isEmpty ? nil : .rcdAssign(panelId: panel.id, feederId: feederId, switchIds: ids)
        }
    }
}

extension SiteIndex {
    public func switches(fedBy sw: Switch) -> [Switch] { fedByID[sw.id] ?? [] }

    public func feeder(of sw: Switch) -> Switch? {
        guard !Site.chain(above: sw.id, in: feederIDs).contains(sw.id) else { return nil }
        return sw.feederId.flatMap { self.sw(id: $0) }
    }

    public func feeders(of sw: Switch) -> [Switch] {
        feeder(of: sw).map { [$0] + feeders(of: $0) } ?? []
    }

    public func powerPath(of sw: Switch) -> [Switch] {
        var path: [Switch] = []
        var next = above(sw)
        while let at = next, at.id != sw.id, !path.contains(where: { $0.id == at.id }) {
            path.append(at)
            next = above(at)
        }
        return path
    }

    public func sharedFeeder(of switches: [Switch]) -> Switch? {
        guard let first = switches.first, switches.count > 1 else { return nil }
        return feeders(of: first).first { feeder in
            switches.dropFirst().allSatisfy { sw in feeders(of: sw).contains { $0.id == feeder.id } }
        }
    }

    public func mapsThings(_ sw: Switch) -> Bool {
        !sw.things.isEmpty || (!sw.explainsItself && switches(fedBy: sw).isEmpty)
    }

    public func cutsPower(_ sw: Switch) -> Bool {
        sw.type == .main || sw.type == .rcd || !switches(fedBy: sw).isEmpty
    }

    public func feeds(_ sw: Switch) -> String {
        let named = Lookup.feeds(sw)
        let fed = switches(fedBy: sw)
        return named.isEmpty && !fed.isEmpty ? "Feeds \(Lookup.codes(fed))" : named
    }

    public func way(from sw: Switch, to target: Switch) -> String {
        guard let panel = panel(of: target) else { return "" }
        if self.panel(of: sw)?.id == panel.id { return Position.nextTo(target, from: sw, in: panel) }
        return "\(panel.name), \(Position.words(target, in: panel))"
    }

    private func above(_ sw: Switch) -> Switch? {
        if let feeder = feeder(of: sw) { return feeder }
        guard let main = panel(of: sw)?.switches.first(where: { $0.type == .main }), main.id != sw.id,
            !feeders(of: main).contains(where: { $0.id == sw.id })
        else { return nil }
        return main
    }
}
