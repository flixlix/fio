import FioKit
import SwiftUI

struct FeedSections: View {
    let sw: Switch
    let panelID: String
    let index: SiteIndex

    @Environment(AppModel.self) private var model
    @State private var picking: FeedSheet.Mode?

    var body: some View {
        let feeder = index.feeder(of: sw)
        let fed = index.switches(fedBy: sw)
        Group {
            if feeder != nil || !model.usesSingleStack {
                section("Fed by", button: feeder == nil ? "Choose" : "Change", opens: .fedBy) {
                    if let feeder {
                        link(feeder, detail: Position.capitalized(index.way(from: sw, to: feeder)))
                    } else {
                        Text("Nothing set").foregroundStyle(.secondary)
                    }
                }
            }
            if !fed.isEmpty || !model.usesSingleStack {
                section("Feeds", button: fed.isEmpty ? "Add" : "Change", opens: .feeds) {
                    if fed.isEmpty { Text("No other switches").foregroundStyle(.secondary) }
                    ForEach(fed) { link($0) }
                }
            }
        }
        .sheet(item: $picking) { mode in
            FeedSheet(mode: mode, sw: sw, panelID: panelID, index: index)
        }
    }

    private func section(
        _ title: String, button: String, opens mode: FeedSheet.Mode, @ViewBuilder content: () -> some View
    ) -> some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack {
                Text(title).font(.fio(.headline, .semibold))
                Spacer()
                if !model.usesSingleStack {
                    Button(button) { picking = mode }
                        .font(.fio(.body, .medium))
                        .accessibilityLabel(
                            "\(button) what \(mode == .feeds ? "\(sw.code) feeds" : "feeds \(sw.code)")")
                }
            }
            content()
        }
    }

    private func link(_ other: Switch, detail: String? = nil) -> some View {
        NavigationLink(value: Route.sw(other.id)) {
            HStack {
                SwitchRow(sw: other, title: index.summary(of: other), detail: detail)
                Spacer(minLength: 0)
                Image(systemName: "chevron.right").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary)
            }
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
    }
}

struct FeedSheet: View {
    enum Mode: Identifiable {
        case fedBy
        case feeds

        var id: Self { self }
    }

    let mode: Mode
    let sw: Switch
    let panelID: String
    let index: SiteIndex

    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    @State private var picked: Set<String>
    @State private var failed = false

    init(mode: Mode, sw: Switch, panelID: String, index: SiteIndex) {
        self.mode = mode
        self.sw = sw
        self.panelID = panelID
        self.index = index
        let connected = mode == .feeds ? index.switches(fedBy: sw) : index.feeder(of: sw).map { [$0] } ?? []
        _picked = State(initialValue: Set(connected.map(\.id)))
    }

    private var switches: [Switch] { index.switches.filter { picked.contains($0.id) } }

    private var moving: [Switch] {
        guard mode == .feeds else { return [] }
        return switches.filter { other in index.feeder(of: other).map { $0.id != sw.id } ?? false }
    }

    private var start: SwitchRef {
        let shown = mode == .fedBy ? index.feeder(of: sw) ?? sw : sw
        return SwitchRef(panelId: index.panel(of: shown)?.id ?? panelID, switchId: shown.id)
    }

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    SwitchPicker(
                        site: index.site,
                        selection: Binding(get: { nil }, set: { $0.map { pick($0.switchId) } }),
                        state: { picked.contains($0.id) ? .off : .todo },
                        canPick: { $0.id != sw.id },
                        start: start
                    )
                    .padding(.vertical, 8)
                } footer: {
                    Text(note)
                }
                if !switches.isEmpty {
                    Section {
                        ForEach(switches) { other in
                            SwitchRow(sw: other, title: index.summary(of: other), detail: index.location(of: other))
                        }
                        .onDelete { offsets in picked.subtract(offsets.map { switches[$0].id }) }
                    }
                }
            }
            .navigationTitle(mode == .feeds ? "What does \(sw.code) feed?" : "What feeds \(sw.code)?")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
            }
            .flowBottomBar {
                PrimaryButton("Done", action: save)
            }
            .alert("That didn’t save. Try again.", isPresented: $failed) {
                Button("OK", role: .cancel) {}
            }
        }
        .presentationDetents([.large])
    }

    private var note: String {
        if mode == .fedBy { return "Tap the switch that \(sw.code) goes off with. Tap it again to clear it." }
        guard !moving.isEmpty else { return "Tap every switch that goes off with \(sw.code)." }
        let feeders = index.switches.filter { other in moving.contains { $0.feederId == other.id } }
        let verb = feeders.count == 1 ? "feeds" : "feed"
        let them = moving.count == 1 ? "it" : "them"
        return
            "\(Lookup.codes(feeders)) \(verb) \(Lookup.codes(moving)) now. Done moves \(them) to \(sw.code)."
    }

    private func pick(_ id: String) {
        if picked.contains(id) {
            picked.remove(id)
        } else if mode == .feeds {
            picked.insert(id)
        } else {
            picked = [id]
        }
    }

    private func save() {
        let site = index.site
        let ops =
            mode == .feeds
            ? site.opsToSetFed(by: sw.id, picked) : site.opsToFeed(from: picked.first, [sw.id])
        Task {
            if await model.perform(ops) {
                dismiss()
            } else {
                failed = true
            }
        }
    }
}
