import FioKit
import SwiftUI

struct SeveralSwitchesView: View {
    let need: Need
    let room: Room
    let breakers: [Module]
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
                ForEach(breakers) { module in
                    if let panel = index.panel(of: module) {
                        NavigationLink(
                            value: Route.answer(
                                need, moduleID: module.id,
                                pointIDs: module.points.filter { $0.roomId == room.id }.map(\.id))
                        ) {
                            VStack(alignment: .leading, spacing: 10) {
                                HStack(spacing: 12) {
                                    CodeBadge(module: module)
                                    VStack(alignment: .leading, spacing: 2) {
                                        Text(Lookup.feeds(module)).font(.fio(.body, .medium)).foregroundStyle(.primary)
                                        Text(Position.sentence(module, in: panel, panelCount: index.site.panels.count))
                                            .font(.fio(.subheadline))
                                            .foregroundStyle(.secondary)
                                    }
                                    Spacer(minLength: 0)
                                    Image(systemName: "chevron.right").font(.footnote.weight(.semibold))
                                        .foregroundStyle(.tertiary)
                                }
                                RowStrip(
                                    panel: panel, row: module.row, state: { $0.id == module.id ? .off : .todo },
                                    focus: module.id, height: 44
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
    let moduleID: String
    var pointIDs: [String] = []

    @Environment(AppModel.self) private var model

    var body: some View {
        SiteContent { index in
            if let module = index.module(id: moduleID) {
                let page = ScrollView {
                    VStack(alignment: .leading, spacing: 24) {
                        AnswerCard(need: need, module: module, pointIDs: pointIDs, index: index, isCard: false)
                        if need == .code || pointIDs.isEmpty {
                            FeedsList(module: module, index: index)
                        }
                        SafetyNote()
                    }
                    .padding(20)
                }
                .background(Color(.systemBackground))
                .navigationTitle(need == .code ? index.title(of: module) : module.code)
                .navigationBarTitleDisplayMode(.inline)
                if need == .code {
                    page
                } else {
                    page.flowBottomBar {
                        PrimaryButton(need == .job ? "It’s off" : "It’s back on") {
                            model.findPath = []
                        }
                        if let next = fallback(for: module, in: index) {
                            Button("That didn’t work") {
                                model.findPath.append(.answer(need, moduleID: next.id, pointIDs: pointIDs))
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
        .toolbar { ShareSiteLinkButton(route: .module(moduleID)) }
    }

    private func fallback(for module: Module, in index: SiteIndex) -> Module? {
        if module.type == .breaker, let rcd = index.rcd(protecting: module) { return rcd }
        guard module.type != .main else { return nil }
        return index.panel(of: module)?.modules.first { $0.type == .main }
    }
}
