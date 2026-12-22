import FioKit
import SwiftUI

struct AnswerView: View {
    let switchID: String
    var thingIDs: [String] = []

    var body: some View {
        SiteContent { index in
            if let sw = index.sw(id: switchID), let panel = index.panel(of: sw) {
                ScrollViewReader { proxy in
                    ScrollView {
                        VStack(alignment: .leading, spacing: 28) {
                            VStack(alignment: .leading, spacing: 6) {
                                Text(eyebrow(sw, index)).font(.fio(.body)).foregroundStyle(.secondary)
                                Text(sw.code).fioHeading(.largeTitle)
                                Text(Position.sentence(sw, in: panel, panelCount: index.site.panels.count))
                                    .font(.fio(.title3))
                            }
                            RowStrip(panel: panel, row: sw.row, state: { $0.id == sw.id ? .off : .todo }, focus: sw.id)
                                .allowsHitTesting(false)
                                .accessibilityHidden(true)
                            details(sw, panel, index, proxy)
                        }
                        .padding(20)
                    }
                }
                .background(Color(.systemBackground))
            } else {
                ContentUnavailableView("Not on this panel", systemImage: "questionmark.square.dashed")
            }
        }
        .navigationTitle("")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar { ShareSiteLinkButton(route: .sw(switchID)) }
    }

    @ViewBuilder
    private func details(_ sw: Switch, _ panel: Panel, _ index: SiteIndex, _ proxy: ScrollViewProxy) -> some View {
        switch sw.type {
        case .breaker:
            if sw.things.isEmpty {
                NothingOnSwitch(sw: sw, panelID: panel.id, siteID: index.site.id)
            } else {
                ThingList(
                    title: thingIDs.isEmpty ? "Turns off" : "Also turns off",
                    things: sw.things.filter { !thingIDs.contains($0.id) },
                    roomID: sw.things.first { thingIDs.contains($0.id) }?.roomId, index: index)
            }
            SafetyNote()
            AnswerHelp(sw: sw, panel: panel, thingIDs: thingIDs, index: index) { topic in
                Task { withAnimation { proxy.scrollTo(topic) } }
            }
        case .rcd:
            ResetSteps(sw: sw, protected: index.breakers(protectedBy: sw))
            SmellNote()
            ProtectedList(rcd: sw, index: index)
        case .main:
            Text("Cuts power to everything on this panel.").font(.fio(.body))
            ResetSteps(sw: sw)
            SmellNote()
            SafetyNote()
        case .other:
            EmptyView()
        }
    }

    private func eyebrow(_ sw: Switch, _ index: SiteIndex) -> String {
        let picked = sw.things.filter { thingIDs.contains($0.id) }
        guard let first = picked.first else {
            return [sw.label.isEmpty ? sw.type.title : sw.label, sw.rating].filter { !$0.isEmpty }
                .joined(separator: " · ")
        }
        let names = Lookup.join(picked.map(\.name))
        guard let room = index.roomName(first.roomId), picked.allSatisfy({ $0.roomId == first.roomId }) else {
            return names
        }
        return "\(names) · \(room)"
    }
}

private struct ThingList: View {
    let title: String
    let things: [Thing]
    let roomID: String?
    let index: SiteIndex

    var body: some View {
        if things.isEmpty {
            Text("Nothing else is on this switch.").foregroundStyle(.secondary)
        } else {
            VStack(alignment: .leading, spacing: 12) {
                Text(title).font(.fio(.headline, .semibold))
                ForEach(things) { thing in
                    HStack {
                        Text(thing.name)
                        Spacer()
                        if thing.roomId != roomID, let room = index.roomName(thing.roomId) {
                            Text(room).foregroundStyle(.secondary)
                        }
                    }
                }
            }
        }
    }
}

private struct NothingOnSwitch: View {
    @Environment(AppModel.self) private var model
    let sw: Switch
    let panelID: String
    let siteID: SiteID

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text(sw.isSpare ? "Nothing went dark when it was tried." : "Nothing recorded on it yet.")
                .foregroundStyle(.secondary)
            if !model.usesSingleStack {
                Button(sw.isSpare ? "Not a spare, check it later" : "Find out what it feeds") {
                    if sw.isSpare {
                        Task { await model.checkLater(SwitchRef(panelId: panelID, switchId: sw.id)) }
                    } else {
                        model.flow = .mapping(siteID)
                    }
                }
                .font(.fio(.body, .medium))
            }
        }
    }
}

private struct ProtectedList: View {
    let rcd: Switch
    let index: SiteIndex

    var body: some View {
        let protected = index.breakers(protectedBy: rcd)
        if !protected.isEmpty {
            VStack(alignment: .leading, spacing: 14) {
                Text("Turns off").font(.fio(.headline, .semibold))
                ForEach(protected) { breaker in
                    NavigationLink(value: Route.sw(breaker.id)) {
                        HStack {
                            SwitchRow(sw: breaker, title: index.summary(of: breaker))
                            Spacer(minLength: 0)
                            Image(systemName: "chevron.right").font(.footnote.weight(.semibold))
                                .foregroundStyle(.tertiary)
                        }
                        .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                }
            }
        }
    }
}
