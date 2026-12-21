import FioKit
import SwiftUI

struct AnswerView: View {
    let switchID: String
    var thingIDs: [String] = []

    var body: some View {
        SiteContent { index in
            if let sw = index.sw(id: switchID), let panel = index.panel(of: sw) {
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
                        details(sw, panel, index)
                    }
                    .padding(20)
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
    private func details(_ sw: Switch, _ panel: Panel, _ index: SiteIndex) -> some View {
        switch sw.type {
        case .breaker:
            if sw.things.isEmpty {
                NothingOnSwitch(siteID: index.site.id)
            } else {
                ThingList(
                    title: thingIDs.isEmpty ? "Turns off" : "Also turns off",
                    things: sw.things.filter { !thingIDs.contains($0.id) },
                    roomID: sw.things.first { thingIDs.contains($0.id) }?.roomId, index: index)
            }
            SafetyNote()
            DidNotWork(sw: sw, panel: panel, index: index)
        case .rcd:
            ResetSteps(code: sw.code)
            ProtectedList(rcd: sw, index: index)
        case .main:
            Text("Cuts power to everything on this panel.").font(.fio(.body))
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
    let siteID: SiteID

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("Nothing recorded on it yet.").foregroundStyle(.secondary)
            if !model.usesSingleStack {
                Button("Find out what it feeds") { model.flow = .mapping(siteID) }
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

private struct DidNotWork: View {
    let sw: Switch
    let panel: Panel
    let index: SiteIndex

    private var rcd: Switch? { index.rcd(protecting: sw) }
    private var main: Switch? { panel.switches.first { $0.type == .main } }

    var body: some View {
        if rcd != nil || main != nil {
            DisclosureGroup {
                VStack(alignment: .leading, spacing: 20) {
                    if let upstream = rcd ?? main {
                        VStack(alignment: .leading, spacing: 8) {
                            Text("Still no power?").font(.fio(.body, .semibold))
                            Text(
                                "If \(sw.code) is up, look at \(upstream.code), \(Position.nextTo(upstream, from: sw, in: panel))."
                            )
                        }
                    }
                    if let rcd { ResetSteps(code: rcd.code) }
                    if let main {
                        VStack(alignment: .leading, spacing: 8) {
                            Text("Still has power?").font(.fio(.body, .semibold))
                            Text(
                                "Switch off \(main.code), the main switch, \(Position.nextTo(main, from: sw, in: panel))."
                            )
                        }
                    }
                }
                .padding(.top, 12)
                .frame(maxWidth: .infinity, alignment: .leading)
            } label: {
                Text("That didn’t work").font(.fio(.body, .medium)).foregroundStyle(Color.fioAccent)
            }
        }
    }
}

private struct ResetSteps: View {
    let code: String

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("If \(code) is down").font(.fio(.body, .semibold))
            ForEach(Array(steps.enumerated()), id: \.offset) { offset, step in
                HStack(alignment: .firstTextBaseline, spacing: 10) {
                    Text("\(offset + 1).").monospacedDigit().foregroundStyle(.secondary)
                    Text(step)
                }
            }
        }
    }

    private var steps: [String] {
        [
            "Unplug what you used last.",
            "Push \(code) all the way up.",
            "If it drops again, leave it down and call an electrician.",
        ]
    }
}
