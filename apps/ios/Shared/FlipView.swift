import FioKit
import SwiftUI

struct FlipView: View {
    let thing: PendingThing
    let hunch: SwitchRef?

    @Environment(AppModel.self) private var model
    @Environment(SiteEditor.self) private var editor
    @Environment(FlowNavigator.self) private var navigator
    @State private var order: [SwitchRef] = []
    @State private var attempt = 0
    @State private var outcome: Outcome?
    @State private var big: SwitchRef?

    private enum Outcome: Equatable {
        case found(SwitchRef)
        case bigSwitch(SwitchRef)
        case notFound
    }

    private var current: SwitchRef? { attempt < order.count ? order[attempt] : nil }

    private var previousCode: String? {
        attempt > 0 && attempt <= order.count ? editor.site.sw(order[attempt - 1])?.code : nil
    }

    var body: some View {
        let ref = current
        let sw = ref.flatMap { editor.site.sw($0) }
        let panel = ref.flatMap { editor.site.panel(id: $0.panelId) }
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                if outcome == nil {
                    ProgressHeader(
                        title: "Switch \(min(attempt + 1, max(1, order.count))) of \(max(1, order.count))",
                        value: Double(min(attempt + 1, order.count)) / Double(max(1, order.count))
                    )
                }
                switch outcome {
                case .found(let found):
                    let code = editor.site.sw(found)?.code ?? ""
                    let names = (editor.site.sw(found)?.things ?? []).map { "“\($0.name)”" }
                    OutcomeCard(
                        symbol: "checkmark.circle.fill", title: "Switch \(code) back on",
                        text:
                            "Found it: \(Lookup.join(names)) \(names.count == 1 ? "is" : "are") on \(code). That’s saved."
                    )
                case .bigSwitch(let found):
                    let code = editor.site.sw(found)?.code ?? ""
                    OutcomeCard(
                        symbol: "exclamationmark.circle.fill", title: "Switch \(code) back on",
                        text:
                            "\(code) feeds other switches. One of those turns “\(thing.name)” off."
                    )
                case .notFound:
                    if let previousCode { BackOn(code: previousCode) }
                    OutcomeCard(
                        symbol: "questionmark.circle.fill", title: "No switch turned it off",
                        text:
                            "“\(thing.name)” stays on your list, so you can try again later. It may be on another panel, or have no power."
                    )
                case nil:
                    if let sw, let panel {
                        if let previousCode { BackOn(code: previousCode) }
                        VStack(alignment: .leading, spacing: 6) {
                            Text("Switch off \(sw.code)").fioHeading(.largeTitle)
                            Text(Position.describe(sw, in: panel)).font(.fio(.title3)).foregroundStyle(.secondary)
                        }
                        RowStrip(
                            panel: panel,
                            row: sw.row,
                            state: { $0.id == sw.id ? .off : .dimmed },
                            focus: sw.id
                        )
                        Text("Is “\(thing.name)” off now?").fioHeading(.title2)
                        if attempt == 0 { SaveWorkNote() }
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
            case .found(let found):
                PrimaryButton("Done") { navigator.leave(model) }
                SecondaryButton("Something else went off too") { navigator.push(.walk(found)) }
                SecondaryButton("Check another thing", action: another)
            case .bigSwitch:
                PrimaryButton("Keep looking") {
                    outcome = nil
                    no()
                }
            case .notFound:
                PrimaryButton("Start over") {
                    attempt = 0
                    outcome = nil
                }
                SecondaryButton("See what’s left") { navigator.push(.review) }
            case nil:
                PrimaryButton("Yes, it’s off") { yes(ref, sw) }
                SecondaryButton("No, still on", action: no)
                SecondaryButton("Much more went off") { big = ref }
                    .modifier(BigSwitchDialog(ref: $big) { outcome = .bigSwitch($0) })
            }
        }
        .onAppear {
            if order.isEmpty {
                order = editor.progress.flipOrder(hunch: hunch)
                if order.isEmpty { outcome = .notFound }
            }
            noteSwitchedOff()
        }
        .onChange(of: attempt, noteSwitchedOff)
        .onChange(of: outcome, noteSwitchedOff)
    }

    private func noteSwitchedOff() {
        navigator.switchedOff = outcome == nil ? current : nil
    }

    private func yes(_ ref: SwitchRef?, _ sw: Switch?) {
        guard let ref, let sw else { return }
        guard editor.site.mapsThings(sw) else {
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
