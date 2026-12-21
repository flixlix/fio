import FioKit
import SwiftUI

struct AnswerCard: View {
    let need: Need
    let sw: Switch
    let thingIDs: [String]
    let index: SiteIndex
    var isCard = true

    var body: some View {
        let panel = index.panel(of: sw)
        let rcd = index.rcd(protecting: sw)
        VStack(alignment: .leading, spacing: 16) {
            VStack(alignment: .leading, spacing: 8) {
                if let eyebrow {
                    Text(eyebrow).font(.fio(.subheadline)).foregroundStyle(.secondary)
                }
                Text(need.heading(for: sw)).fioHeading(.largeTitle)
                if let summary, need == .code || thingIDs.isEmpty {
                    Text(summary).font(.fio(.body))
                }
                if let panel {
                    Text(Position.sentence(sw, in: panel, panelCount: index.site.panels.count))
                        .font(.fio(.body))
                }
            }
            if let panel {
                VStack(alignment: .leading, spacing: 8) {
                    RowStrip(
                        panel: panel, row: sw.row, state: { $0.id == sw.id ? .off : .todo }, focus: sw.id
                    )
                    .allowsHitTesting(false)
                    .accessibilityHidden(true)
                    Text("\(Position.stepper(sw.row, of: max(1, panel.rowCount))) · \(panel.name)")
                        .font(.fio(.footnote))
                        .foregroundStyle(.secondary)
                }
            }
            if let meta { Text(meta).font(.fio(.subheadline)).foregroundStyle(.secondary) }
            switch sw.type {
            case .breaker:
                if !thingIDs.isEmpty {
                    AlsoCutsCard(
                        others: others, index: index,
                        title: need == .off ? "Also on \(sw.code)" : "This also turns off")
                }
                if need == .off, let rcd, let panel {
                    RcdCheckCard(sw: sw, rcd: rcd, panel: panel, index: index)
                }
            case .rcd:
                if need == .job {
                    AlsoCutsCard(
                        others: index.breakers(protectedBy: sw).flatMap(\.things).filter {
                            !thingIDs.contains($0.id)
                        }, index: index)
                } else {
                    RcdResetCard(rcd: sw, index: index, expanded: need == .off)
                }
            case .main:
                Text("Cuts power to everything on this panel, the network cabinet too if it’s fed from here.")
                    .font(.fio(.callout))
                    .foregroundStyle(.secondary)
            case .other:
                EmptyView()
            }
        }
        .padding(.vertical, isCard ? 6 : 0)
    }

    private var eyebrow: String? {
        if need == .off, sw.type != .main, thingIDs.isEmpty { return "Most likely" }
        let picked = index.site.panels.flatMap(\.switches).flatMap(\.things).filter { thingIDs.contains($0.id) }
        guard let first = picked.first else { return nil }
        let names = picked.count == 1 ? first.name : Lookup.join(picked.map(\.name))
        guard let room = index.roomName(first.roomId) else { return names }
        return "\(names) · \(room)"
    }

    private var summary: String? {
        switch sw.type {
        case .breaker:
            let feeds = Lookup.feeds(sw)
            return feeds.isEmpty ? "Nothing recorded on it yet." : Position.capitalized(feeds) + "."
        case .rcd:
            return "Cuts \(index.range(of: sw)) together."
        case .main:
            return "The main switch."
        case .other:
            return sw.label.isEmpty ? nil : sw.label
        }
    }

    private var meta: String? {
        var parts: [String] = []
        if !sw.rating.isEmpty { parts.append(sw.rating) }
        if sw.type == .breaker, let rcd = index.rcd(protecting: sw), need != .off {
            parts.append("behind \(rcd.code)")
        }
        return parts.isEmpty || need != .code ? nil : parts.joined(separator: " · ")
    }

    private var others: [Thing] {
        guard !thingIDs.isEmpty else { return [] }
        return sw.things.filter { !thingIDs.contains($0.id) }
    }
}

struct AlsoCutsCard: View {
    let others: [Thing]
    let index: SiteIndex
    var title = "This also turns off"

    var body: some View {
        if others.isEmpty {
            Text("Nothing else is on this switch.")
                .font(.fio(.callout))
                .foregroundStyle(.secondary)
        } else {
            VStack(alignment: .leading, spacing: 0) {
                Text(title)
                    .font(.fio(.subheadline, .medium))
                    .foregroundStyle(.secondary)
                    .padding(.bottom, 4)
                ForEach(others) { thing in
                    HStack {
                        Text(thing.name)
                        Spacer()
                        if let room = index.roomName(thing.roomId) {
                            Text(room).foregroundStyle(.secondary)
                        }
                    }
                    .font(.fio(.body))
                    .padding(.vertical, 8)
                    Divider()
                }
            }
        }
    }
}

struct RcdCheckCard: View {
    let sw: Switch
    let rcd: Switch
    let panel: Panel
    let index: SiteIndex

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("Is \(sw.code) still up?").font(.fio(.body, .semibold))
            Text(
                "Then look at \(rcd.code), \(Position.nextTo(rcd, from: sw, in: panel)). If \(rcd.code) is down, it cut \(index.range(of: rcd)) together."
            )
            .font(.fio(.callout))
            .foregroundStyle(.secondary)
            ResetSteps(rcd: rcd, expanded: false)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

struct RcdResetCard: View {
    let rcd: Switch
    let index: SiteIndex
    let expanded: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("If \(rcd.code) is down, everything on \(index.range(of: rcd)) is off.")
                .font(.fio(.callout))
                .foregroundStyle(.secondary)
            ResetSteps(rcd: rcd, expanded: expanded)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}
