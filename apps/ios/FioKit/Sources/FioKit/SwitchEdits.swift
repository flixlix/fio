import Foundation

public struct SwitchEdits: Hashable, Sendable {
    static let longestCode = 16
    static let longestRating = 32
    static let widest = 12

    public var code: String
    public var rating: String
    public var slots: Int
    public var gap: Int

    private let panel: Panel
    private let sw: Switch

    public init(_ sw: Switch, in panel: Panel) {
        self.panel = panel
        self.sw = sw
        code = sw.code
        rating = sw.rating
        slots = sw.slots
        gap = sw.emptyBefore
    }

    public var isCodeTaken: Bool {
        panel.switches.contains { $0.id != sw.id && FioText.normalize($0.code) == FioText.normalize(newCode) }
    }

    public var canSave: Bool { !newCode.isEmpty && (newCode == sw.code || !isCodeTaken) }

    public var allowedSlots: ClosedRange<Int> {
        1...max(sw.slots, min(Self.widest, fill.allowedSlots(for: edited).upperBound))
    }

    public var allowedGap: ClosedRange<Int> { fill.allowedGap(for: edited) }

    public var preview: Panel {
        var preview = panel
        preview.switches = panel.switches.map { $0.id == sw.id ? edited : $0 }
        return preview
    }

    public var ops: [SiteOp] {
        guard edited != sw else { return [] }
        let patch = SwitchPatch(
            code: newCode == sw.code ? nil : newCode, rating: newRating == sw.rating ? nil : newRating,
            slots: slots == sw.slots ? nil : slots, gap: gap == sw.emptyBefore ? nil : gap)
        return [.switchUpdate(panelId: panel.id, switchId: sw.id, patch: patch)]
    }

    private var fill: RowFill { RowFill(panel: preview, letter: "") }
    private var newCode: String { tidy(code, Self.longestCode) }
    private var newRating: String { tidy(rating, Self.longestRating) }

    private var edited: Switch {
        var edited = sw
        edited.code = newCode
        edited.rating = newRating
        edited.slots = slots
        if gap != sw.emptyBefore { edited.gap = gap > 0 ? gap : nil }
        return edited
    }

    private func tidy(_ text: String, _ longest: Int) -> String {
        String(text.trimmingCharacters(in: .whitespacesAndNewlines).prefix(longest))
            .trimmingCharacters(in: .whitespaces)
    }
}

extension SwitchType {
    public var usualRatings: [String] {
        switch self {
        case .breaker: ["B6", "B10", "B13", "B16", "B20", "B32", "C16", "3×B16"]
        case .rcd: ["25 A 30 mA", "40 A 30 mA", "63 A 30 mA", "40 A 300 mA"]
        case .main: ["40 A", "63 A", "3×63 A"]
        case .other: ["Type 2", "Type 1+2"]
        }
    }
}
