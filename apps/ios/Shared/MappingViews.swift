import FioKit
import SwiftUI

struct WayMenu: ViewModifier {
    @Environment(FlowNavigator.self) private var navigator
    let switchTo: FlowStep
    let switchTitle: String
    let switchSymbol: String

    func body(content: Content) -> some View {
        content.toolbar {
            ToolbarItem(placement: .primaryAction) {
                Menu {
                    Button(switchTitle, systemImage: switchSymbol) { navigator.replaceTop(with: switchTo) }
                    Button("See what’s left", systemImage: "checklist") { navigator.push(.review) }
                } label: {
                    Label("More", systemImage: "ellipsis.circle")
                }
            }
        }
    }
}

struct NextSwitchView: View {
    let requested: ModuleRef?

    @Environment(SiteEditor.self) private var editor
    @Environment(FlowNavigator.self) private var navigator
    @State private var picked: ModuleRef?
    @State private var usedRequest = false
    @State private var panelID: String?
    @State private var picking = false

    private var target: ModuleRef? {
        if let picked { return picked }
        if let requested, !usedRequest { return requested }
        return editor.progress.nextSwitch(preferring: panelID)
    }

    var body: some View {
        let progress = editor.progress
        let total = progress.totalCount()
        let mapped = progress.mappedCount()
        let ref = target
        let panel = ref.flatMap { editor.site.panel(id: $0.panelId) }
        let module = ref.flatMap { editor.site.module($0) }
        let finishedPanel = panelChange(to: ref)
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                ProgressHeader(
                    title: "\(mapped) of \(total) switches mapped",
                    detail: total == mapped ? "All done" : "\(total - mapped) to go",
                    value: Double(mapped) / Double(max(1, total))
                )
                if let finishedPanel, let panel {
                    DoneCard(
                        title: "\(finishedPanel.name) is done",
                        text: "Next is \(panel.name). Go to that panel and keep going.")
                } else if let panel, let module {
                    VStack(alignment: .leading, spacing: 6) {
                        Text("Next up").font(.fio(.footnote, .semibold)).foregroundStyle(.secondary).textCase(
                            .uppercase)
                        Text("Switch off \(module.code)").fioHeading(.largeTitle)
                        Text(Position.describe(module, in: panel)).font(.fio(.title3)).foregroundStyle(.secondary)
                    }
                    RowStrip(
                        panel: panel,
                        row: module.row,
                        state: { $0.id == module.id ? .off : editor.state(of: $0) },
                        focus: module.id
                    )
                    StepCard(steps: ["Flip \(module.code) down", "Walk around and note what went dead"])
                } else {
                    DoneCard(
                        title: "Every switch is mapped",
                        text: "Each switch has been switched off and checked. See what’s left, or close.")
                }
            }
            .padding(20)
        }
        .background(Color(.systemGroupedBackground))
        .navigationTitle(panel?.name ?? "Mapping")
        .navigationBarTitleDisplayMode(.inline)
        .flowChrome()
        .modifier(WayMenu(switchTo: .name(nil), switchTitle: "Start at a socket or light", switchSymbol: "lightbulb"))
        .flowBottomBar {
            if finishedPanel != nil, let ref {
                PrimaryButton("Go on with \(panel?.name ?? "the next panel")") { panelID = ref.panelId }
            } else if let ref, let module {
                PrimaryButton("\(module.code) is off, start walking") {
                    usedRequest = true
                    picked = nil
                    panelID = ref.panelId
                    navigator.push(.walk(ref))
                }
                SecondaryButton("Pick a different switch") { picking = true }
            } else {
                PrimaryButton("See what’s left") { navigator.push(.review) }
            }
        }
        .sheet(isPresented: $picking) {
            PickSwitchSheet(site: editor.site, current: ref, state: { editor.state(of: $0) }) { picked = $0 }
        }
        .onAppear {
            if panelID == nil { panelID = ref?.panelId }
        }
    }

    private func panelChange(to ref: ModuleRef?) -> Panel? {
        guard let ref, let panelID, ref.panelId != panelID, picked == nil else { return nil }
        guard let previous = editor.site.panel(id: panelID), editor.progress.totalCount(in: previous) > 0 else {
            return nil
        }
        return previous
    }
}

private struct DoneCard: View {
    let title: String
    let text: String

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Image(systemName: "checkmark.seal.fill").font(.largeTitle).foregroundStyle(Color.fioAccent)
            Text(title).fioHeading(.title2)
            Text(text).font(.fio(.body)).foregroundStyle(.secondary)
        }
        .padding(18)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(
            Color(.secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 18, style: .continuous))
    }
}

private struct PickSwitchSheet: View {
    let site: Site
    let state: (Module) -> SwitchState
    let onPick: (ModuleRef) -> Void

    @Environment(\.dismiss) private var dismiss
    @State private var selection: ModuleRef?

    init(
        site: Site, current: ModuleRef?, state: @escaping (Module) -> SwitchState, onPick: @escaping (ModuleRef) -> Void
    ) {
        self.site = site
        self.state = state
        self.onPick = onPick
        _selection = State(initialValue: current)
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    SwitchPicker(site: site, selection: $selection, state: state)
                    if let selection, let module = site.module(selection), let panel = site.panel(id: selection.panelId)
                    {
                        Text("\(module.code) · \(Position.words(module, in: panel))")
                            .font(.fio(.subheadline, .semibold))
                    }
                }
                .padding(20)
            }
            .background(Color(.systemGroupedBackground))
            .navigationTitle("Pick a switch")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Use this one") {
                        if let selection { onPick(selection) }
                        dismiss()
                    }
                    .disabled(selection == nil)
                }
            }
        }
        .presentationDetents([.height(300), .large])
        .presentationBackground(Color(.systemGroupedBackground))
    }
}
