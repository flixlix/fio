import Foundation

extension Position {
    public static func place(index: Int, count: Int) -> String {
        if count <= 1 { return "the only switch" }
        if index <= 0 { return "far left" }
        if index >= count - 1 { return "far right" }
        let fromRight = count - index
        return fromRight < index + 1 ? "\(ordinal(fromRight)) from the right" : "\(ordinal(index + 1)) from the left"
    }

    public static func words(_ module: Module, in panel: Panel) -> String {
        let row = panel.modules.filter { $0.row == module.row }
        let index = row.firstIndex { $0.id == module.id } ?? 0
        let place = place(index: index, count: row.count)
        guard let rowText = Position.row(module.row, of: panel.rowCount) else { return place }
        return rowText + ", " + place
    }

    public static func sentence(_ module: Module, in panel: Panel, panelCount: Int) -> String {
        let text = words(module, in: panel)
        if panelCount > 1 { return "\(panel.name), \(text)." }
        return capitalized(text) + "."
    }

    public static func nextTo(_ target: Module, from module: Module, in panel: Panel) -> String {
        guard target.row == module.row else { return words(target, in: panel) }
        let row = panel.modules.filter { $0.row == module.row }
        guard let a = row.firstIndex(where: { $0.id == module.id }),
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

    public static func feeds(_ module: Module, limit: Int = 3) -> String {
        if !module.label.isEmpty { return module.label }
        let names = module.points.map(\.name)
        guard names.count > limit else { return join(names) }
        return join(Array(names.prefix(limit - 1)) + ["\(names.count - limit + 1) more"])
    }
}

public enum LikelyCause: Hashable, Sendable {
    case one(Module)
    case shared(rcd: Module, breakers: [Module])
    case several([Module])
}

extension SiteIndex {
    public func likelyCause(of breakers: [Module]) -> LikelyCause? {
        var unique: [Module] = []
        for module in breakers where !unique.contains(where: { $0.id == module.id }) { unique.append(module) }
        guard let first = unique.first else { return nil }
        if unique.count == 1 { return .one(first) }
        let rcds = unique.map { rcd(protecting: $0)?.id }
        if let id = rcds.first ?? nil, rcds.allSatisfy({ $0 == id }), let rcd = module(id: id) {
            return .shared(rcd: rcd, breakers: unique)
        }
        return .several(unique)
    }
}
