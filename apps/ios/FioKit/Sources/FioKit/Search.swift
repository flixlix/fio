import Foundation

public struct SearchResult: Hashable, Sendable, Identifiable {
    public var switchID: String
    public var matches: [Entry]
    public var isDirect: Bool

    public var id: String { switchID }
}

public struct BreakerAnswer: Hashable, Sendable {
    public var breaker: Switch
    public var feeder: Switch?
    public var matches: [Thing]

    public init(breaker: Switch, feeder: Switch?, matches: [Thing]) {
        self.breaker = breaker
        self.feeder = feeder
        self.matches = matches
    }
}

extension SiteIndex {
    private static let questionWords: Set<String> = [
        "which", "what", "where", "who", "breaker", "breakers", "fuse", "fuses", "circuit", "circuits",
        "is", "are", "the", "a", "an", "for", "of", "to", "off", "on", "switch", "turn", "cut", "in",
        "my", "our", "does", "do", "i", "need", "controls", "control", "feeds", "feed", "powers", "with",
        "and", "at", "it", "that", "this", "kill", "isolate", "please", "tell", "me", "find", "s",
    ]

    public func search(_ query: String) -> [SearchResult] {
        let tokens = FioText.words(query)
        guard !tokens.isEmpty else { return [] }

        let direct = sw(key: FioText.slug(query))?.id
        var order = [direct].compactMap(\.self)
        var grouped: [String: [Entry]] = [:]

        for entry in entries where SiteIndex.matches(entry, all: tokens) {
            if entry.switchID != direct, grouped[entry.switchID] == nil { order.append(entry.switchID) }
            grouped[entry.switchID, default: []].append(entry)
        }
        for sw in named where sw.id != direct {
            let words = FioText.words(sw.label).joined(separator: " ")
            if tokens.allSatisfy(words.contains) { order.append(sw.id) }
        }

        return order.map { SearchResult(switchID: $0, matches: grouped[$0] ?? [], isDirect: $0 == direct) }
    }

    public func answer(question: String) -> [BreakerAnswer] {
        let tokens = FioText.words(question).filter { !SiteIndex.questionWords.contains($0) }
        guard !tokens.isEmpty else { return [] }

        var scored: [(entry: Entry, score: Int)] = []
        for entry in entries {
            let score = tokens.reduce(0) { $0 + (SiteIndex.matches(entry, token: $1) ? 1 : 0) }
            if score > 0 { scored.append((entry, score)) }
        }
        guard let best = scored.map(\.score).max() else { return [] }

        var order: [String] = []
        var things: [String: [Thing]] = [:]
        for (entry, score) in scored where score == best {
            let id = entry.switchID
            guard let thing = sw(id: id)?.things.first(where: { $0.id == entry.thingID }) else { continue }
            if things[id] == nil { order.append(id) }
            things[id, default: []].append(thing)
        }

        return order.compactMap { id in
            guard let breaker = sw(id: id) else { return nil }
            return BreakerAnswer(breaker: breaker, feeder: feeder(of: breaker), matches: things[id] ?? [])
        }
    }

    static func matches(_ entry: Entry, all tokens: [String]) -> Bool {
        tokens.allSatisfy { matches(entry, token: $0) }
    }

    static func matches(_ entry: Entry, token: String) -> Bool {
        FioText.isCodeLike(token) ? entry.words.contains(token) : entry.haystack.contains(token)
    }
}

extension SiteIndex {
    public func spokenAnswer(_ answers: [BreakerAnswer]) -> String {
        guard let first = answers.first else {
            return "I couldn't find that in \(site.name)."
        }
        if answers.count == 1 {
            var sentence = "Switch off \(first.breaker.code)"
            if !first.breaker.label.isEmpty { sentence += " (\(first.breaker.label))" }
            sentence += ", \(location(of: first.breaker).lowercased())."
            if let feeder = first.feeder { sentence += " If you can't find it, \(feeder.code) cuts it too." }
            return sentence
        }
        let options = answers.prefix(3).map { answer in
            guard let thing = answer.matches.first else { return answer.breaker.code }
            let room = roomName(thing.roomId).map { "\($0) " } ?? ""
            return "\(answer.breaker.code) for the \(room)\(thing.name.lowercased())"
        }
        let list =
            options.count == 2
            ? options.joined(separator: " or ")
            : options.dropLast().joined(separator: ", ") + ", or " + options.last!
        return "It could be \(list)."
    }
}
