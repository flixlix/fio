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
    let requested: SwitchRef?

    @Environment(SiteEditor.self) private var editor
    @Environment(FlowNavigator.self) private var navigator
    @State private var picked: SwitchRef?
    @State private var usedRequest = false
    @State private var panelID: String?
    @State private var picking = false
    @State private var previous: SwitchRef?

    private var target: SwitchRef? {
        if let picked { return picked }
        if let requested, !usedRequest { return requested }
        return editor.progress.nextSwitch(after: editor.mapping.last, skipping: navigator.skipped)
    }

    private func leftOutEarlier(_ ref: SwitchRef) -> Bool {
        guard picked == nil, requested == nil || usedRequest else { return false }
        return editor.progress.goesBack(to: ref, from: editor.mapping.last)
    }

    var body: some View {
        let progress = editor.progress
        let total = progress.totalCount()
        let mapped = progress.mappedCount()
        let ref = target
        let panel = ref.flatMap { editor.site.panel(id: $0.panelId) }
        let sw = ref.flatMap { editor.site.sw($0) }
        let finishedPanel = panelChange(to: ref)
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                ProgressHeader(
                    title: "\(mapped) of \(total) switches mapped",
                    value: Double(mapped) / Double(max(1, total))
                )
                if let finishedPanel, let panel {
                    DoneCard(
                        title: progress.mappedCount(in: finishedPanel) == progress.totalCount(in: finishedPanel)
                            ? "\(finishedPanel.name) is done" : "Next panel",
                        text: "Go to \(panel.name) and keep going.")
                } else if let ref, let panel, let sw {
                    if let previous, previous != ref, let code = editor.site.sw(previous)?.code {
                        BackOn(code: code)
                    }
                    VStack(alignment: .leading, spacing: 6) {
                        Text("Switch off \(sw.code)").fioHeading(.largeTitle)
                        Text(Position.describe(sw, in: panel)).font(.fio(.title3)).foregroundStyle(.secondary)
                        if leftOutEarlier(ref) {
                            Text("You left this one out earlier.").font(.fio(.body, .medium))
                        }
                    }
                    RowStrip(
                        panel: panel,
                        row: sw.row,
                        state: { $0.id == sw.id ? .off : editor.state(of: $0) },
                        focus: sw.id
                    )
                    Text("Then walk around and see what went dark.").font(.fio(.body))
                    if mapped == 0, previous == nil { SaveWorkNote() }
                } else {
                    if let previous, let code = editor.site.sw(previous)?.code { BackOn(code: code) }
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
            } else if let ref, let sw {
                PrimaryButton("\(sw.code) is off") {
                    usedRequest = true
                    picked = nil
                    panelID = ref.panelId
                    previous = ref
                    editor.updateMapping { $0.last = ref }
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

    private func panelChange(to ref: SwitchRef?) -> Panel? {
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
    let state: (Switch) -> SwitchState
    let onPick: (SwitchRef) -> Void

    @Environment(\.dismiss) private var dismiss
    @State private var selection: SwitchRef?

    init(
        site: Site, current: SwitchRef?, state: @escaping (Switch) -> SwitchState, onPick: @escaping (SwitchRef) -> Void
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
                    if let selection, let sw = site.sw(selection), let panel = site.panel(id: selection.panelId) {
                        Text("\(sw.code) · \(Position.words(sw, in: panel))")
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
