import FioKit
import SwiftUI

struct AnswerHelp: View {
    enum Topic: CaseIterable {
        case stillOn
        case dead

        var anchor: String { "help-\(self)" }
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
                .id(topic.anchor)
            }
            Divider()
        }
        .sheet(isPresented: $moving) {
            WrongSwitchSheet(sw: sw, panel: panel, things: things, index: index)
        }
    }

    private func title(_ topic: Topic) -> String {
        let name = things.count == 1 ? things[0].name : "Something"
        return topic == .stillOn ? "\(name) still has power" : "\(name) has no power"
    }

    private func header(_ topic: Topic) -> some View {
        Button {
            let opens = open != topic
            withAnimation(reduceMotion ? .linear(duration: 0) : .fioSettle) {
                open = opens ? topic : nil
            } completion: {
                if opens { onOpen(topic) }
            }
        } label: {
            HStack {
                Text(title(topic)).multilineTextAlignment(.leading).font(.fio(.body, .medium))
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
                Text(
                    "To be sure, switch off \(main.code), the main switch, \(Position.words(main, in: panel)). Everything goes off."
                )
            }
        }
    }

    private var dead: some View {
        VStack(alignment: .leading, spacing: 16) {
            Text("Is \(sw.code) down? Unplug what you used last, then push it all the way up.")
            let path = index.powerPath(of: sw)
            if let first = path.first {
                if first.type != .main { Text("If \(first.code) drops too, leave \(sw.code) off.") }
                nextUp(from: sw, to: first)
                ResetSteps(sw: first, fed: index.switches(fedBy: first))
                ForEach(Array(zip(path, path.dropFirst())), id: \.1.id) { from, to in
                    nextUp(from: from, to: to)
                }
            }
            SmellNote()
        }
    }

    private func nextUp(from: Switch, to: Switch) -> some View {
        let hint =
            switch to.type {
            case .rcd: "the one with the test button, "
            case .main: "the main switch, "
            case .breaker, .other: ""
            }
        return Text("Is \(from.code) up? Then look at \(to.code), \(hint)\(index.way(from: from, to: to)).")
    }
}

struct ResetSteps: View {
    let sw: Switch
    var fed: [Switch] = []

    var body: some View {
        VStack(alignment: .leading, spacing: 20) {
            StepList(title: "If \(sw.code) is down", steps: first)
            if fed.count > 1 {
                StepList(title: "If it drops again", steps: oneByOne)
            } else {
                Text("If it drops again, leave it down and call an electrician.")
            }
        }
    }

    private var first: [String] {
        [
            "Unplug what you used last.",
            "Push \(sw.code) all the way up. If it stays up, don’t plug that thing back in.",
        ]
    }

    private var oneByOne: [String] {
        [
            "Switch off \(Lookup.codes(fed)).",
            "Push \(sw.code) up.",
            "Switch them back on one by one.",
            "Leave off the one that makes \(sw.code) drop and call an electrician.",
            "If \(sw.code) still drops, leave it off and call an electrician.",
        ]
    }
}

private struct StepList: View {
    let title: String
    let steps: [String]

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(title).font(.fio(.body, .semibold))
            ForEach(Array(steps.enumerated()), id: \.offset) { offset, step in
                HStack(alignment: .firstTextBaseline, spacing: 10) {
                    Text("\(offset + 1).").monospacedDigit().foregroundStyle(.secondary)
                    Text(step)
                }
            }
        }
    }
}
