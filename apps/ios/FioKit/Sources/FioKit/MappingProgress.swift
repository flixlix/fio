public struct MappingProgress: Hashable, Sendable {
    public var labelled: Int
    public var tried: Int
    public var total: Int

    public var isDone: Bool { tried == total }

    public var hasStarted: Bool { labelled + tried > 0 }

    public var fraction: Double { total == 0 ? 1 : Double(tried) / Double(total) }

    public var title: String {
        if total == 0 { return "No switches to try" }
        let tried = "\(tried) of \(total) tried"
        return labelled == 0 || isDone ? tried : "\(labelled) labelled, \(tried)"
    }
}
