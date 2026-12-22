import FioKit
import SwiftUI

struct AnswerHelp: View {
    enum Topic: String, CaseIterable {
        case stillOn = "It still has power"
        case dead = "It has no power"
    }

    let sw: Switch
    let panel: Panel
    let thingIDs: [String]
    let index: SiteIndex
    let onOpen: (Topic) -> Void

    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var open: Topic?
    @State private var moving = false

    private var rcd: Switch? { index.rcd(protecting: sw) }
    private var main: Switch? { panel.switches.first { $0.type == .main } }
    private var things: [Thing] {
        thingIDs.isEmpty ? sw.things : sw.things.filter { thingIDs.contains($0.id) }
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            ForEach(Topic.allCases, id: \.self) { topic in
                Divider()
                VStack(alignment: .leading, spacing: 0) {
                    header(topic)
                    if open == topic {
                        content(topic)
                            .padding(.bottom, 20)
                            .frame(maxWidth: .infinity, alignment: .leading)
                            .transition(.opacity)
                    }
                }
                .id(topic)
            }
            Divider()
        }
        .sheet(isPresented: $moving) {
            WrongSwitchSheet(sw: sw, panel: panel, things: things, site: index.site)
        }
    }

    private func header(_ topic: Topic) -> some View {
        Button {
            let opens = open != topic
            withAnimation(reduceMotion ? nil : .fioSettle) { open = opens ? topic : nil }
            if opens { onOpen(topic) }
        } label: {
            HStack {
                Text(topic.rawValue).font(.fio(.body, .medium))
                Spacer()
                Image(systemName: "chevron.down")
                    .font(.footnote.weight(.semibold))
                    .foregroundStyle(.secondary)
                    .rotationEffect(.degrees(open == topic ? 180 : 0))
            }
            .frame(minHeight: 52)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityValue(open == topic ? "Open" : "Closed")
    }

    @ViewBuilder
    private func content(_ topic: Topic) -> some View {
        switch topic {
        case .stillOn: stillOn
        case .dead: dead
        }
    }

    private var stillOn: some View {
        VStack(alignment: .leading, spacing: 16) {
            let others = index.othersToTry(insteadOf: sw, for: things)
            if !others.isEmpty {
                Text("Switch \(sw.code) back on and try:")
                ForEach(others) { other in
                    SwitchRow(sw: other, title: index.summary(of: other), detail: index.location(of: other))
                }
                if !things.isEmpty, !model.usesSingleStack {
                    VStack(alignment: .leading, spacing: 8) {
                        Text("Found the right switch?").font(.fio(.body, .semibold))
                        Button("Pick the right one") { moving = true }
                            .font(.fio(.body, .medium))
                            .buttonStyle(.bordered)
                    }
                }
            }
            if let main {
                Text("To be sure, switch off \(main.code), the main switch, \(place(main)). Everything goes off.")
            }
        }
    }

    private var dead: some View {
        VStack(alignment: .leading, spacing: 16) {
            Text("Is \(sw.code) down? Unplug what you used last, then push it all the way up.")
            if let rcd {
                Text("Is \(sw.code) up? Then look at \(rcd.code), \(place(rcd)).")
                ResetSteps(sw: rcd, protected: index.breakers(protectedBy: rcd))
            } else if let main {
                Text("Is \(sw.code) up? Then look at \(main.code), the main switch, \(place(main)).")
                ResetSteps(sw: main)
            }
            SmellNote()
        }
    }

    private func place(_ target: Switch) -> String {
        Position.nextTo(target, from: sw, in: panel)
    }
}

struct ResetSteps: View {
    let sw: Switch
    var protected: [Switch] = []

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("If \(sw.code) is down").font(.fio(.body, .semibold))
            ForEach(Array(steps.enumerated()), id: \.offset) { offset, step in
                HStack(alignment: .firstTextBaseline, spacing: 10) {
                    Text("\(offset + 1).").monospacedDigit().foregroundStyle(.secondary)
                    Text(step)
                }
            }
        }
    }

    private var steps: [String] {
        ["Unplug what you used last.", "Push \(sw.code) all the way up.", ifItDropsAgain]
    }

    private var ifItDropsAgain: String {
        guard protected.count > 1 else {
            return "If it drops again, leave it down and call an electrician."
        }
        return "If it drops again, switch off \(Lookup.codes(protected)), push \(sw.code) up, "
            + "then switch them back on one by one. Leave the one that drops it off and call an electrician."
    }
}
