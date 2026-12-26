import Foundation

public struct ParsedLabel: Hashable, Sendable {
    public let code: String
    public let rating: String
    public let label: String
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

        return ParsedLabel(
            code: code, rating: rating, label: text(raw.dropFirst(used)))
    }

    static let punctuation = CharacterSet(charactersIn: ":,.-–")

    static func text(_ tokens: ArraySlice<String>) -> String {
        tokens.joined(separator: " ").trimmingCharacters(in: punctuation.union(.whitespaces))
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
