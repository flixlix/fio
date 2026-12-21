import Foundation

public enum ParsedLabel: Hashable, Sendable {
    case module(code: String, type: ModuleType, rating: String, label: String)
    case port(n: Int, text: String, poe: Bool)
}

public enum LabelParser {
    public static func parse(_ text: String) -> [ParsedLabel] {
        text.split(whereSeparator: \.isNewline).compactMap { parseLine(String($0)) }
    }

    public static func parseLine(_ line: String) -> ParsedLabel? {
        let raw =
            line
            .split(whereSeparator: { $0.isWhitespace || $0 == "|" || $0 == ";" })
            .map(String.init)
            .filter { !$0.trimmingCharacters(in: punctuation).isEmpty }
        let tokens = raw.map { $0.trimmingCharacters(in: punctuation) }
        guard let first = tokens.first else { return nil }

        if let port = portNumber(first, next: tokens.dropFirst().first) {
            let rest = tokens.dropFirst(port.consumed)
            let poe = rest.contains { FioText.normalize($0) == "poe" }
            return .port(n: port.n, text: text(raw.dropFirst(port.consumed)), poe: poe)
        }

        let code = first.uppercased()
        guard FioText.isCodeLike(FioText.normalize(code)) else { return nil }
        var used = 1

        var rating = ""
        if used < tokens.count, isRating(tokens[used]) {
            rating = normalizedRating(tokens[used])
            used += 1
        }
        if rating.hasSuffix(" A"), used < tokens.count, let milliamps = milliamps(tokens[used]) {
            rating += " \(milliamps) mA"
            used += 1
        }

        return .module(code: code, type: moduleType(forCode: code), rating: rating, label: text(raw.dropFirst(used)))
    }

    static let punctuation = CharacterSet(charactersIn: ":,.-–")

    static func text(_ tokens: ArraySlice<String>) -> String {
        tokens.joined(separator: " ").trimmingCharacters(in: punctuation.union(.whitespaces))
    }

    static func portNumber(_ token: String, next: String?) -> (n: Int, consumed: Int)? {
        let lower = token.lowercased()
        if lower == "port" || lower == "p", let next, let n = Int(next), n > 0 { return (n, 2) }
        for prefix in ["port", "p"] where lower.hasPrefix(prefix) {
            if let n = Int(lower.dropFirst(prefix.count)), n > 0 { return (n, 1) }
        }
        return nil
    }

    public static func moduleType(forCode code: String) -> ModuleType {
        let upper = code.trimmingCharacters(in: .whitespaces).uppercased()
        let letters = String(upper.prefix { $0.isLetter })
        let rest = upper.dropFirst(letters.count)
        if ["FI", "RCD", "RCCB", "FID", "RCBO"].contains(where: { upper.hasPrefix($0) }) { return .rcd }
        guard rest.allSatisfy(\.isNumber) else { return .breaker }
        if ["Q", "HS", "MAIN", "SLS", "HAS"].contains(letters) { return .main }
        if ["SPD", "ÜSS", "USS", "SPS", "ZS", "TS", "K", "KL"].contains(letters) { return .other }
        return .breaker
    }

    static func isRating(_ token: String) -> Bool {
        let upper = token.uppercased().replacingOccurrences(of: "X", with: "×")
        let body = upper.split(separator: "×").last.map(String.init) ?? upper
        if let letter = body.first, "BCDK".contains(letter), let amps = Int(body.dropFirst()), (1...125).contains(amps)
        {
            return true
        }
        if body.hasSuffix("A"), let amps = Int(body.dropLast()), (1...125).contains(amps) { return true }
        return false
    }

    static func milliamps(_ token: String) -> Int? {
        let lower = token.lowercased()
        guard lower.hasSuffix("ma") else { return nil }
        return Int(lower.dropLast(2))
    }

    static func normalizedRating(_ token: String) -> String {
        let upper = token.uppercased().replacingOccurrences(of: "X", with: "×")
        if upper.hasSuffix("A"), upper.dropLast().last?.isNumber == true { return String(upper.dropLast()) + " A" }
        return upper
    }
}
