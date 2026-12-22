import Foundation

extension Position {
    public static func place(index: Int, count: Int, isFull: Bool) -> String {
        if count <= 1, isFull { return "the only switch" }
        if index <= 0 { return "far left" }
        guard isFull else { return "\(ordinal(index + 1)) from the left" }
        if index >= count - 1 { return "far right" }
        let fromRight = count - index
        return fromRight < index + 1 ? "\(ordinal(fromRight)) from the right" : "\(ordinal(index + 1)) from the left"
    }

    public static func words(_ sw: Switch, in panel: Panel) -> String {
        let row = panel.switches.filter { $0.row == sw.row }
        let index = row.firstIndex { $0.id == sw.id } ?? 0
        let used = row.reduce(0) { $0 + max(1, $1.slots) }
        let place = place(index: index, count: row.count, isFull: used >= panel.slotsPerRow)
        guard let rowText = Position.row(sw.row, of: panel.rowCount) else { return place }
        return rowText + ", " + place
    }

    public static func sentence(_ sw: Switch, in panel: Panel, panelCount: Int) -> String {
        let text = words(sw, in: panel)
        if panelCount > 1 { return "\(panel.name), \(text)." }
        return capitalized(text) + "."
    }

    public static func nextTo(_ target: Switch, from sw: Switch, in panel: Panel) -> String {
        guard target.row == sw.row else { return words(target, in: panel) }
        let row = panel.switches.filter { $0.row == sw.row }
        guard let a = row.firstIndex(where: { $0.id == sw.id }),
            let b = row.firstIndex(where: { $0.id == target.id })
        else { return words(target, in: panel) }
        let steps = abs(a - b)
        let side = b < a ? "left" : "right"
        return steps == 1 ? "right next to it on the \(side)" : "\(steps) to the \(side)"
    }
}

public enum Lookup {
    public static func join(_ parts: [String]) -> String {
        switch parts.count {
        case 0: ""
        case 1: parts[0]
        case 2: parts.joined(separator: " and ")
        default: parts.dropLast().joined(separator: ", ") + " and " + parts.last!
        }
    }

    public static func feeds(_ sw: Switch, limit: Int = 3) -> String {
        if !sw.label.isEmpty { return sw.label }
        let names = sw.things.map(\.name)
        guard names.count > limit else { return join(names) }
        return join(Array(names.prefix(limit - 1)) + ["\(names.count - limit + 1) more"])
    }
}

public enum LikelyCause: Hashable, Sendable {
    case one(Switch)
    case shared(rcd: Switch, breakers: [Switch])
    case several([Switch])
}

extension SiteIndex {
    public func likelyCause(of breakers: [Switch]) -> LikelyCause? {
        var unique: [Switch] = []
        for sw in breakers where !unique.contains(where: { $0.id == sw.id }) { unique.append(sw) }
        guard let first = unique.first else { return nil }
        if unique.count == 1 { return .one(first) }
        let rcds = unique.map { rcd(protecting: $0)?.id }
        if let id = rcds.first ?? nil, rcds.allSatisfy({ $0 == id }), let rcd = sw(id: id) {
            return .shared(rcd: rcd, breakers: unique)
        }
        return .several(unique)
    }
}
