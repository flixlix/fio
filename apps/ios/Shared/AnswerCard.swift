import FioKit
import SwiftUI

struct AnswerCard: View {
    let need: Need
    let module: Module
    let pointIDs: [String]
    let index: SiteIndex
    var isCard = true

    var body: some View {
        let panel = index.panel(of: module)
        let rcd = index.rcd(protecting: module)
        VStack(alignment: .leading, spacing: 16) {
            VStack(alignment: .leading, spacing: 8) {
                if let eyebrow {
                    Text(eyebrow).font(.fio(.subheadline)).foregroundStyle(.secondary)
                }
                Text(need.heading(for: module)).fioHeading(.largeTitle)
                if let summary, need == .code || pointIDs.isEmpty {
                    Text(summary).font(.fio(.body))
                }
                if let panel {
                    Text(Position.sentence(module, in: panel, panelCount: index.site.panels.count))
                        .font(.fio(.body))
                }
            }
            if let panel {
                VStack(alignment: .leading, spacing: 8) {
                    RowStrip(
                        panel: panel, row: module.row, state: { $0.id == module.id ? .off : .todo }, focus: module.id
                    )
                    .allowsHitTesting(false)
                    .accessibilityHidden(true)
                    Text("\(Position.stepper(module.row, of: max(1, panel.rowCount))) · \(panel.name)")
                        .font(.fio(.footnote))
                        .foregroundStyle(.secondary)
                }
            }
            if let meta { Text(meta).font(.fio(.subheadline)).foregroundStyle(.secondary) }
            switch module.type {
            case .breaker:
                if !pointIDs.isEmpty {
                    AlsoCutsCard(
                        others: others, index: index,
                        title: need == .off ? "Also on \(module.code)" : "This also turns off")
                }
                if need == .off, let rcd, let panel {
                    RcdCheckCard(module: module, rcd: rcd, panel: panel, index: index)
                }
            case .rcd:
                if need == .job {
                    AlsoCutsCard(
                        others: index.breakers(protectedBy: module).flatMap(\.points).filter {
                            !pointIDs.contains($0.id)
                        }, index: index)
                } else {
                    RcdResetCard(rcd: module, index: index, expanded: need == .off)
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
        if need == .off, module.type != .main, pointIDs.isEmpty { return "Most likely" }
        let picked = index.site.panels.flatMap(\.modules).flatMap(\.points).filter { pointIDs.contains($0.id) }
        guard let first = picked.first else { return nil }
        let names = picked.count == 1 ? first.name : Lookup.join(picked.map(\.name))
        guard let room = index.roomName(first.roomId) else { return names }
        return "\(names) · \(room)"
    }

    private var summary: String? {
        switch module.type {
        case .breaker:
            let feeds = Lookup.feeds(module)
            return feeds.isEmpty ? "Nothing recorded on it yet." : Position.capitalized(feeds) + "."
        case .rcd:
            return "Cuts \(index.range(of: module)) together."
        case .main:
            return "The main switch."
        case .other:
            return module.label.isEmpty ? nil : module.label
        }
    }

    private var meta: String? {
        var parts: [String] = []
        if !module.rating.isEmpty { parts.append(module.rating) }
        if module.type == .breaker, let rcd = index.rcd(protecting: module), need != .off {
            parts.append("behind \(rcd.code)")
        }
        return parts.isEmpty || need != .code ? nil : parts.joined(separator: " · ")
    }

    private var others: [Point] {
        guard !pointIDs.isEmpty else { return [] }
        return module.points.filter { !pointIDs.contains($0.id) }
    }
}

struct AlsoCutsCard: View {
    let others: [Point]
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
                ForEach(others) { point in
                    HStack {
                        Text(point.name)
                        Spacer()
                        if let room = index.roomName(point.roomId) {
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
    let module: Module
    let rcd: Module
    let panel: Panel
    let index: SiteIndex

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("Is \(module.code) still up?").font(.fio(.body, .semibold))
            Text(
                "Then look at \(rcd.code), \(Position.nextTo(rcd, from: module, in: panel)). If \(rcd.code) is down, it cut \(index.range(of: rcd)) together."
            )
            .font(.fio(.callout))
            .foregroundStyle(.secondary)
            ResetSteps(rcd: rcd, expanded: false)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

struct RcdResetCard: View {
    let rcd: Module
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
