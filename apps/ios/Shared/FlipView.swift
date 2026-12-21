import FioKit
import SwiftUI

struct FlipView: View {
    let thing: PendingThing
    let hunch: ModuleRef?

    @Environment(SiteEditor.self) private var editor
    @Environment(FlowNavigator.self) private var navigator
    @State private var order: [ModuleRef] = []
    @State private var attempt = 0
    @State private var outcome: Outcome?

    private enum Outcome: Equatable {
        case found(ModuleRef)
        case bigSwitch(ModuleRef)
        case notFound
    }

    private var current: ModuleRef? { attempt < order.count ? order[attempt] : nil }

    var body: some View {
        let ref = current
        let module = ref.flatMap { editor.site.module($0) }
        let panel = ref.flatMap { editor.site.panel(id: $0.panelId) }
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                ProgressHeader(
                    title: thing.name,
                    detail: "Try \(min(attempt + 1, max(1, order.count)))",
                    value: Double(min(attempt + 1, order.count)) / Double(max(1, order.count))
                )
                switch outcome {
                case .found(let found):
                    let code = editor.site.module(found)?.code ?? ""
                    OutcomeCard(
                        symbol: "checkmark.circle.fill", title: "Found it",
                        text: "\(code) feeds “\(thing.name)”. Switch \(code) back on.")
                case .bigSwitch(let found):
                    let code = editor.site.module(found)?.code ?? ""
                    OutcomeCard(
                        symbol: "exclamationmark.circle.fill", title: "\(code) switches off a lot at once",
                        text:
                            "It’s a bigger switch that protects others, so it isn’t the answer. Switch \(code) back on. “\(thing.name)” stays on your list."
                    )
                case .notFound:
                    OutcomeCard(
                        symbol: "questionmark.circle.fill", title: "No switch turned it off",
                        text:
                            "“\(thing.name)” stays on your list, so you can try again later. It may be on another panel, or have no power."
                    )
                case nil:
                    if let module, let panel {
                        VStack(alignment: .leading, spacing: 6) {
                            Text("Switch off \(module.code)").fioHeading(.largeTitle)
                            Text(Position.describe(module, in: panel)).font(.fio(.title3)).foregroundStyle(.secondary)
                        }
                        RowStrip(
                            panel: panel,
                            row: module.row,
                            state: { $0.id == module.id ? .off : .dimmed },
                            focus: module.id
                        )
                        StepCard(steps: ["Flip \(module.code) down", "Check “\(thing.name)”"])
                        Text("Is “\(thing.name)” off now?").fioHeading(.title2)
                    }
                }
            }
            .padding(20)
        }
        .background(Color(.systemGroupedBackground))
        .navigationTitle("Start at a thing")
        .navigationBarTitleDisplayMode(.inline)
        .flowChrome()
        .flowBottomBar {
            switch outcome {
            case .found:
                PrimaryButton("Check another thing", action: another)
                SecondaryButton("See what’s left") { navigator.push(.review) }
            case .bigSwitch, .notFound:
                PrimaryButton("Start over") {
                    attempt = 0
                    outcome = nil
                }
                SecondaryButton("See what’s left") { navigator.push(.review) }
            case nil:
                PrimaryButton("Yes, it’s off") { yes(ref, module) }
                SecondaryButton("No, still on", action: no)
                if let module {
                    Text("If it’s still on, switch \(module.code) back on and fio shows the next one.")
                        .font(.fio(.footnote))
                        .foregroundStyle(.secondary)
                        .multilineTextAlignment(.center)
                }
            }
        }
        .onAppear {
            if order.isEmpty {
                order = editor.progress.flipOrder(hunch: hunch)
                if order.isEmpty { outcome = .notFound }
            }
        }
    }

    private func yes(_ ref: ModuleRef?, _ module: Module?) {
        guard let ref, let module else { return }
        guard module.type.isMappable else {
            outcome = .bigSwitch(ref)
            return
        }
        let latest = editor.pending(thing.id) ?? thing
        if editor.attach(latest, to: ref) { outcome = .found(ref) }
    }

    private func no() {
        attempt += 1
        if attempt >= order.count { outcome = .notFound }
    }

    private func another() {
        navigator.pop()
        if case .name = navigator.path.last {
            navigator.replaceTop(with: .name(nil))
        } else {
            navigator.push(.name(nil))
        }
    }
}

private struct OutcomeCard: View {
    let symbol: String
    let title: String
    let text: String

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Image(systemName: symbol).font(.largeTitle).foregroundStyle(Color.fioAccent)
            Text(title).fioHeading(.title2)
            Text(text).font(.fio(.body)).foregroundStyle(.secondary)
        }
        .padding(18)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(
            Color(.secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 18, style: .continuous))
    }
}
