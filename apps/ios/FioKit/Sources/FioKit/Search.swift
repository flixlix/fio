import Foundation

public struct SearchResult: Hashable, Sendable, Identifiable {
    public var feed: Feed
    public var matches: [Entry]
    public var isDirect: Bool

    public var id: Feed { feed }
}

public struct BreakerAnswer: Hashable, Sendable {
    public var breaker: Module
    public var rcd: Module?
    public var matches: [Point]

    public init(breaker: Module, rcd: Module?, matches: [Point]) {
        self.breaker = breaker
        self.rcd = rcd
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

        var order: [Feed] = []
        var grouped: [Feed: [Entry]] = [:]
        var direct: Feed?

        if let target = target(forKey: FioText.slug(query)) {
            switch target {
            case .module(let module): direct = .module(module.id)
            case .port(let cabinetID, let n, _): direct = .port(cabinetID: cabinetID, n: n)
            }
            if let direct {
                order.append(direct)
                grouped[direct] = []
            }
        }

        for entry in entries where SiteIndex.matches(entry, all: tokens) {
            if grouped[entry.feed] == nil { order.append(entry.feed) }
            grouped[entry.feed, default: []].append(entry)
        }

        return order.map { SearchResult(feed: $0, matches: grouped[$0] ?? [], isDirect: $0 == direct) }
    }

    public func answer(question: String) -> [BreakerAnswer] {
        let tokens = FioText.words(question).filter { !SiteIndex.questionWords.contains($0) }
        guard !tokens.isEmpty else { return [] }

        var scored: [(entry: Entry, score: Int)] = []
        for entry in entries {
            guard case .module = entry.feed else { continue }
            let score = tokens.reduce(0) { $0 + (SiteIndex.matches(entry, token: $1) ? 1 : 0) }
            if score > 0 { scored.append((entry, score)) }
        }
        guard let best = scored.map(\.score).max() else { return [] }

        var order: [String] = []
        var points: [String: [Point]] = [:]
        for (entry, score) in scored where score == best {
            guard case .module(let id) = entry.feed else { continue }
            guard let point = module(id: id)?.points.first(where: { $0.id == entry.pointID }) else { continue }
            if points[id] == nil { order.append(id) }
            points[id, default: []].append(point)
        }

        return order.compactMap { id in
            guard let breaker = module(id: id) else { return nil }
            return BreakerAnswer(breaker: breaker, rcd: rcd(protecting: breaker), matches: points[id] ?? [])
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
            if let rcd = first.rcd { sentence += " If you can't find it, \(rcd.code) cuts it too." }
            return sentence
        }
        let options = answers.prefix(3).map { answer in
            guard let point = answer.matches.first else { return answer.breaker.code }
            let room = roomName(point.roomId).map { "\($0) " } ?? ""
            return "\(answer.breaker.code) for the \(room)\(point.name.lowercased())"
        }
        let list =
            options.count == 2
            ? options.joined(separator: " or ")
            : options.dropLast().joined(separator: ", ") + ", or " + options.last!
        return "It could be \(list)."
    }
}
