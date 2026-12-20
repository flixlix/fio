import Foundation

public enum FioText {
    public static func normalize(_ text: String) -> String {
        let scalars = text.lowercased().decomposedStringWithCanonicalMapping.unicodeScalars.filter {
            $0.properties.generalCategory != .nonspacingMark
        }
        return String(String.UnicodeScalarView(scalars))
    }

    public static func words(_ text: String) -> [String] {
        var result: [String] = []
        var current = ""
        for character in normalize(text) {
            if character.isLetter || character.isNumber {
                current.append(character)
            } else if !current.isEmpty {
                result.append(current)
                current = ""
            }
        }
        if !current.isEmpty { result.append(current) }
        return result
    }

    public static func slug(_ text: String) -> String {
        words(text).joined(separator: "-")
    }

    public static func isCodeLike(_ word: String) -> Bool {
        let letters = word.prefix { $0.isLetter }
        let rest = word.dropFirst(letters.count)
        return (1...3).contains(letters.count) && !rest.isEmpty && rest.allSatisfy(\.isNumber)
    }
}
