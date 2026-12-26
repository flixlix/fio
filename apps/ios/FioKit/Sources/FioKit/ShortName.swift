import Foundation

public enum ShortName {
    private struct Word {
        let text: String
        let range: Range<String.Index>
    }

    private static let linkingWords = Set(
        """
        and or of to from near next by behind above below under over outside inside beside between for with without \
        at on in the und oder von vom zu zum zur vor hinter uber unter neben bei beim fur mit ohne am an auf aus der \
        die das dem den
        """.split(separator: " ").map(String.init))
    private static let inThe = [" in the", " in der", " in dem", " in", " im"]
    private static let beforeRest = CharacterSet.whitespaces.union(CharacterSet(charactersIn: "-–—:·|."))
    private static let afterRest = CharacterSet.whitespaces.union(CharacterSet(charactersIn: "-–—:·|,("))

    public static func of(_ name: String, in room: String) -> String {
        let roomWords = words(room).map(\.text)
        let nameWords = words(name)
        guard !roomWords.isEmpty, nameWords.count > roomWords.count else { return name }
        guard let rest = afterRoom(name, nameWords, roomWords) ?? beforeRoom(name, nameWords, roomWords) else {
            return name
        }
        let first = rest.prefix { $0.isLetter || $0.isNumber }
        return first.allSatisfy(\.isLowercase) ? Position.capitalized(rest) : rest
    }

    private static func afterRoom(_ name: String, _ words: [Word], _ room: [String]) -> String? {
        let start = words.prefix(room.count)
        guard start.map(\.text) == room, let last = start.last else { return nil }
        let rest = String(name[last.range.upperBound...].drop { isIn(beforeRest, $0) })
        guard rest.first?.isLetter == true, !links(self.words(rest).first) else { return nil }
        return rest
    }

    private static func beforeRoom(_ name: String, _ words: [Word], _ room: [String]) -> String? {
        let end = words.suffix(room.count)
        guard end.map(\.text) == room, let first = end.first, let last = end.last else { return nil }
        let before = String(name[..<first.range.lowerBound])
        let after = name[last.range.upperBound...].trimmingCharacters(in: .whitespaces)
        guard after == (before.hasSuffix("(") ? ")" : "") else { return nil }
        var rest = trimmedEnd(before)
        if let link = inThe.first(where: { rest.lowercased().hasSuffix($0) }) {
            rest = trimmedEnd(String(rest.dropLast(link.count)))
        }
        guard let edge = rest.last, edge.isLetter || edge.isNumber || edge == ")", !links(self.words(rest).last) else {
            return nil
        }
        return rest
    }

    private static func words(_ text: String) -> [Word] {
        var result: [Word] = []
        var start: String.Index?
        for i in text.indices + [text.endIndex] {
            let isWord = i < text.endIndex && (text[i].isLetter || text[i].isNumber || "'’".contains(text[i]))
            if isWord {
                start = start ?? i
            } else if let from = start {
                let plain = FioText.normalize(String(text[from..<i])).filter { !"'’".contains($0) }
                result.append(Word(text: plain, range: from..<i))
                start = nil
            }
        }
        return result
    }

    private static func links(_ word: Word?) -> Bool {
        word.map { linkingWords.contains($0.text) } ?? true
    }

    private static func isIn(_ set: CharacterSet, _ character: Character) -> Bool {
        character.unicodeScalars.allSatisfy(set.contains)
    }

    private static func trimmedEnd(_ text: String) -> String {
        var rest = text
        while let last = rest.last, isIn(afterRest, last) { rest.removeLast() }
        return rest
    }
}

public struct RoomThings: Identifiable, Hashable, Sendable {
    public struct Named: Identifiable, Hashable, Sendable {
        public let id: String
        public let name: String
    }

    public let id: String?
    public let room: String?
    public let things: [Named]
}

extension SiteIndex {
    public func thingsByRoom(_ things: [Thing]) -> [RoomThings] {
        var order: [String?] = []
        for thing in things {
            let id = room(id: thing.roomId)?.room.id
            if !order.contains(id) { order.append(id) }
        }
        return (order.filter { $0 != nil } + order.filter { $0 == nil }).map { id in
            let inRoom = things.filter { room(id: $0.roomId)?.room.id == id }
            let short = inRoom.map { ShortName.of($0.name, in: roomName(id) ?? "") }
            let named = zip(inRoom, short).map { thing, name in
                let clashes = zip(inRoom, short).contains { $1 == name && $0.name != thing.name }
                return RoomThings.Named(id: thing.id, name: clashes ? thing.name : name)
            }
            return RoomThings(id: id, room: roomName(id), things: named)
        }
    }
}
