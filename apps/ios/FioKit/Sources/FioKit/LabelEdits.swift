import Foundation

public struct LabelEdits: Hashable, Sendable {
    static let longestLabel = 120

    private let panels: [Panel]
    private var typed: [String: String] = [:]

    public init(_ site: Site) {
        panels = site.panels
    }

    public subscript(sw: Switch) -> String {
        get { typed[sw.id] ?? sw.label }
        set { typed[sw.id] = newValue }
    }

    public func isChanged(_ sw: Switch) -> Bool { tidy(self[sw]) != sw.label }

    public var ops: [SiteOp] {
        panels.flatMap { panel in
            panel.switches.filter(isChanged).map { sw in
                .switchUpdate(panelId: panel.id, switchId: sw.id, patch: SwitchPatch(label: tidy(self[sw])))
            }
        }
    }

    public var toTranslate: [String] {
        var seen: Set<String> = []
        return switches.filter { !$0.saysEmpty || isChanged($0) }.map { tidy(self[$0]) }
            .filter { !$0.isEmpty && seen.insert($0).inserted }
    }

    public mutating func capitalize() {
        for sw in switches {
            let label = tidy(self[sw])
            self[sw] = label.prefix(1).uppercased() + label.dropFirst()
        }
    }

    public mutating func translate(with translations: [String: String]) {
        for sw in switches where !sw.saysEmpty || isChanged(sw) {
            if let label = translations[tidy(self[sw])] { self[sw] = label }
        }
    }

    private var switches: [Switch] { panels.flatMap(\.switches) }

    private func tidy(_ label: String) -> String {
        let line = label.split(whereSeparator: \.isNewline).joined(separator: " ")
        return String(line.prefix(Self.longestLabel)).trimmingCharacters(in: .whitespaces)
    }
}

public enum LabelLanguage {
    public static let codes = [
        "cs", "da", "de", "en", "es", "fi", "fr", "hu", "it", "nb", "nl", "pl", "pt", "ro", "sk", "sl", "sv", "tr",
        "uk",
    ]

    public static func preferred(from languages: [String]) -> [String] {
        var seen: Set<String> = []
        return languages.map { $0.prefix { $0 != "-" && $0 != "_" }.lowercased() }
            .map { $0 == "no" ? "nb" : $0 }
            .filter { codes.contains($0) && seen.insert($0).inserted }
    }
}
