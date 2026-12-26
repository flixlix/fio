import Foundation

extension Panel {
    private var prefixes: [String] {
        switches.map { Codes.splitCode($0.code) }.filter { !$0.prefix.isEmpty && $0.n != nil }
            .map { $0.prefix.uppercased() }
    }

    public var letterOnCodes: String? {
        let all = prefixes
        let counts = Dictionary(all.map { ($0, 1) }, uniquingKeysWith: +)
        guard let most = counts.values.max() else { return nil }
        return all.first { counts[$0] == most }
    }

    fileprivate func takenLetters(besides own: String?) -> [String] { prefixes.filter { $0 != own } }

    public func opsToUse(letter: String) -> [SiteOp] {
        guard let own = letterOnCodes, own != letter else { return [] }
        return switches.compactMap { sw in
            let (prefix, n) = Codes.splitCode(sw.code)
            guard let n, prefix.uppercased() == own else { return nil }
            return .switchUpdate(panelId: id, switchId: sw.id, patch: SwitchPatch(code: "\(letter)\(n)"))
        }
    }
}

extension Site {
    public func letterChoices(forPanel id: String?) -> [String] {
        let own = id.flatMap(panel(id:))?.letterOnCodes
        let taken = Set(panels.flatMap { $0.takenLetters(besides: $0.id == id ? own : nil) })
        let free = (0..<26).map(Codes.panelLetter(at:)).filter { !taken.contains($0) && $0 != own }
        return (free + [own].compactMap { $0 }).sorted()
    }

    public func letter(ofPanel id: String?) -> String {
        id.flatMap(panel(id:))?.letterOnCodes ?? letterChoices(forPanel: id).first
            ?? Codes.panelLetter(at: panels.count)
    }
}
