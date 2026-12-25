public struct FittedText: Hashable, Sendable {
    public var size: Double
    public var lines: [String]
}

public struct TextBox: Hashable, Sendable {
    public static let lineHeight = 1.15

    public var width: Double
    public var height: Double
    public var largest: Double
    public var smallest: Double

    public init(width: Double, height: Double, largest: Double, smallest: Double) {
        self.width = width
        self.height = height
        self.largest = largest
        self.smallest = smallest
    }

    public func fit(_ text: String, measure: (String, Double) -> Double) -> FittedText {
        var broken: FittedText?
        for size in stride(from: largest, through: smallest, by: -0.5) {
            let wrapped = wrap(text) { measure($0, size) <= width }
            guard Double(wrapped.lines.count) * size * Self.lineHeight <= height else { continue }
            let fitted = FittedText(size: size, lines: wrapped.lines)
            if !wrapped.isBroken { return fitted }
            broken = broken ?? fitted
        }
        if let broken { return broken }
        func fits(_ part: String) -> Bool { measure(part, smallest) <= width }
        let room = max(1, Int(height / (smallest * Self.lineHeight)))
        var lines = Array(wrap(text, fits: fits).lines.prefix(room))
        var last = lines.popLast() ?? ""
        while !last.isEmpty, !fits(last + "…") { last.removeLast() }
        return FittedText(size: smallest, lines: lines + [last.trimmingSuffix(" ") + "…"])
    }

    private func wrap(_ text: String, fits: (String) -> Bool) -> (lines: [String], isBroken: Bool) {
        var lines: [String] = []
        var current = ""
        var isBroken = false
        for word in text.split(whereSeparator: \.isWhitespace).map(String.init) {
            let joined = current.isEmpty ? word : current + " " + word
            if fits(joined) {
                current = joined
                continue
            }
            if !current.isEmpty { lines.append(current) }
            current = ""
            for character in word {
                if !current.isEmpty, !fits(current + String(character)) {
                    lines.append(current)
                    current = ""
                    isBroken = true
                }
                current.append(character)
            }
        }
        if !current.isEmpty { lines.append(current) }
        return (lines, isBroken)
    }
}

extension String {
    fileprivate func trimmingSuffix(_ character: Character) -> String {
        var text = self
        while text.last == character { text.removeLast() }
        return text
    }
}
