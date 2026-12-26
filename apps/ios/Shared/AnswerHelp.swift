import FioKit
import SwiftUI

struct AnswerHelp: View {
    enum Topic {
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
    private var topics: [Topic] { index.powerPath(of: sw).isEmpty ? [.stillOn] : [.stillOn, .dead] }
    private var things: [Thing] {
        thingIDs.isEmpty ? sw.things : sw.things.filter { thingIDs.contains($0.id) }
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            ForEach(topics, id: \.self) { topic in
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
            let path = index.powerPath(of: sw)
            if let first = path.first {
                nextUp(from: sw, to: first)
                ForEach(Array(zip(path, path.dropFirst())), id: \.1.id) { from, to in
                    nextUp(from: from, to: to)
                }
            }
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
