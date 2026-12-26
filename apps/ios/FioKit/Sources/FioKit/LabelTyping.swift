public struct LabelTyping: Hashable, Sendable {
    public let label: String
    public let goesOn: Bool

    public init(_ new: String, over old: String) {
        let lines = new.split(omittingEmptySubsequences: false, whereSeparator: \.isNewline).map(String.init)
        guard lines.count == 2 else {
            self.init(label: lines.filter { !$0.isEmpty }.joined(separator: " "), goesOn: false)
            return
        }
        let (head, tail) = (lines[0], lines[1])
        let replacesSelection =
            old.hasPrefix(head) && old.hasSuffix(tail) && head.count + tail.count <= old.count
        if replacesSelection {
            self.init(label: old, goesOn: true)
        } else if tail.isEmpty {
            self.init(label: head, goesOn: true)
        } else {
            self.init(label: head.isEmpty ? tail : "\(head) \(tail)", goesOn: false)
        }
    }

    private init(label: String, goesOn: Bool) {
        self.label = label
        self.goesOn = goesOn
    }
}
