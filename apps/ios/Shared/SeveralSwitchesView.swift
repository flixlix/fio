import FioKit
import SwiftUI

struct SeveralSwitchesView: View {
    let need: Need
    let room: Room
    let breakers: [Switch]
    let index: SiteIndex

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                VStack(alignment: .leading, spacing: 6) {
                    Text(
                        need == .off
                            ? "Check these \(breakers.count) switches"
                            : "Switch off \(Lookup.join(breakers.map(\.code)))"
                    )
                    .fioHeading(.title)
                    Text(
                        need == .off
                            ? "\(room.name) is fed by \(breakers.count) switches. One of them is probably down."
                            : "\(room.name) is fed by \(breakers.count) switches. Switch off all of them."
                    )
                    .font(.fio(.body))
                    .foregroundStyle(.secondary)
                }
                ForEach(breakers) { sw in
                    if let panel = index.panel(of: sw) {
                        NavigationLink(
                            value: Route.answer(
                                need, switchID: sw.id,
                                thingIDs: sw.things.filter { $0.roomId == room.id }.map(\.id))
                        ) {
                            VStack(alignment: .leading, spacing: 10) {
                                HStack(spacing: 12) {
                                    CodeBadge(sw: sw)
                                    VStack(alignment: .leading, spacing: 2) {
                                        Text(Lookup.feeds(sw)).font(.fio(.body, .medium)).foregroundStyle(.primary)
                                        Text(Position.sentence(sw, in: panel, panelCount: index.site.panels.count))
                                            .font(.fio(.subheadline))
                                            .foregroundStyle(.secondary)
                                    }
                                    Spacer(minLength: 0)
                                    Image(systemName: "chevron.right").font(.footnote.weight(.semibold))
                                        .foregroundStyle(.tertiary)
                                }
                                RowStrip(
                                    panel: panel, row: sw.row, state: { $0.id == sw.id ? .off : .todo },
                                    focus: sw.id, height: 44
                                )
                                .allowsHitTesting(false)
                            }
                            .padding(16)
                            .background(
                                Color(.secondarySystemGroupedBackground),
                                in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                        }
                        .buttonStyle(.plain)
                    }
                }
                SafetyNote()
            }
            .padding(20)
        }
        .background(Color(.systemGroupedBackground))
        .navigationTitle(room.name)
        .navigationBarTitleDisplayMode(.inline)
    }
}

struct AnswerView: View {
    let need: Need
    let switchID: String
    var thingIDs: [String] = []

    @Environment(AppModel.self) private var model

    var body: some View {
        SiteContent { index in
            if let sw = index.sw(id: switchID) {
                let page = ScrollView {
                    VStack(alignment: .leading, spacing: 24) {
                        AnswerCard(need: need, sw: sw, thingIDs: thingIDs, index: index, isCard: false)
                        if need == .code || thingIDs.isEmpty {
                            FeedsList(sw: sw, index: index)
                        }
                        SafetyNote()
                    }
                    .padding(20)
                }
                .background(Color(.systemBackground))
                .navigationTitle(need == .code ? index.title(of: sw) : sw.code)
                .navigationBarTitleDisplayMode(.inline)
                if need == .code {
                    page
                } else {
                    page.flowBottomBar {
                        PrimaryButton(need == .job ? "It’s off" : "It’s back on") {
                            model.findPath = []
                        }
                        if let next = fallback(for: sw, in: index) {
                            Button("That didn’t work") {
                                model.findPath.append(.answer(need, switchID: next.id, thingIDs: thingIDs))
                            }
                            .font(.fio(.body))
                            .foregroundStyle(Color(.label))
                            .frame(maxWidth: .infinity, minHeight: 44)
                        }
                    }
                }
            } else {
                ContentUnavailableView("Not on this panel", systemImage: "questionmark.square.dashed")
            }
        }
        .toolbar { ShareSiteLinkButton(route: .sw(switchID)) }
    }

    private func fallback(for sw: Switch, in index: SiteIndex) -> Switch? {
        if sw.type == .breaker, let rcd = index.rcd(protecting: sw) { return rcd }
        guard sw.type != .main else { return nil }
        return index.panel(of: sw)?.switches.first { $0.type == .main }
    }
}
