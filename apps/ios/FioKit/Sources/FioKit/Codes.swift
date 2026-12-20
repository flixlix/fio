import Foundation

public enum Codes {
    public static func splitCode(_ code: String) -> (prefix: String, n: Int?) {
        let trimmed = code.trimmingCharacters(in: .whitespacesAndNewlines)
        let digits = trimmed.reversed().prefix { $0.isASCII && $0.isNumber }
        guard !digits.isEmpty, let n = Int(String(digits.reversed())) else { return (trimmed, nil) }
        return (String(trimmed.dropLast(digits.count)), n)
    }

    public static func nextCode(_ existing: [String], prefix: String = "F") -> String {
        nextCodes(existing, prefix: prefix, count: 1)[0]
    }

    public static func nextCodes(_ existing: [String], prefix: String, count: Int) -> [String] {
        let p = prefix.uppercased()
        let used = existing.map(splitCode).filter { $0.prefix.uppercased() == p }.map { $0.n ?? 0 }
        let start = (used.max() ?? 0) + 1
        return (0..<max(0, count)).map { "\(prefix)\(start + $0)" }
    }

    public static func compareCodes(_ a: String, _ b: String) -> ComparisonResult {
        a.compare(b, options: [.numeric, .caseInsensitive, .diacriticInsensitive])
    }

    public static func defaultUnits(_ type: ModuleType) -> Int {
        switch type {
        case .breaker: 1
        case .rcd: 2
        case .main: 3
        case .other: 1
        }
    }

    public static func defaultRating(_ type: ModuleType) -> String {
        switch type {
        case .breaker: "B16"
        case .rcd: "40 A 30 mA"
        case .main: "63 A"
        case .other: ""
        }
    }

    public static func panelLetter(at index: Int) -> String {
        let letters = Array("ABCDEFGHIJKLMNOPQRSTUVWXYZ")
        var n = max(0, index)
        var out = ""
        repeat {
            out = String(letters[n % 26]) + out
            n = n / 26 - 1
        } while n >= 0
        return out
    }
}

public enum FioID {
    public static func make(_ prefix: String, length: Int = 10) -> String {
        let alphabet = Array("0123456789abcdefghijklmnopqrstuvwxyz")
        var generator = SystemRandomNumberGenerator()
        let body = (0..<length).map { _ in alphabet[Int(generator.next(upperBound: UInt(alphabet.count)))] }
        return "\(prefix)_\(String(body))"
    }
}
