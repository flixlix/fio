import FioKit
import SwiftUI

struct SwitchPicker: View {
    let site: Site
    @Binding var selection: ModuleRef?
    var state: (Module) -> SwitchState = { _ in .todo }
    var canPick: (Module) -> Bool = { $0.type.isMappable }

    @State private var panelID = ""
    @State private var row = 1

    private var panel: Panel? { site.panel(id: panelID) ?? site.panels.first }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            if site.panels.count > 1 {
                Picker("Panel", selection: $panelID) {
                    ForEach(site.panels) { Text($0.name).tag($0.id) }
                }
                .pickerStyle(.segmented)
            }
            if let panel {
                RowStepper(row: $row, count: max(1, panel.rowCount))
                Text("Tap the switch.")
                    .font(.fio(.footnote))
                    .foregroundStyle(.secondary)
                RowStrip(
                    panel: panel,
                    row: row,
                    state: { tileState($0) },
                    focus: selection?.moduleId,
                    onTap: { module in
                        guard canPick(module) else { return }
                        selection = ModuleRef(panelId: panel.id, moduleId: module.id)
                    }
                )
            }
        }
        .onAppear(perform: start)
        .onChange(of: panelID) {
            if let selection, selection.panelId == panelID, let module = site.module(selection) {
                row = module.row
            } else {
                row = 1
            }
        }
    }

    private func tileState(_ module: Module) -> SwitchState {
        if selection?.moduleId == module.id { return .off }
        return canPick(module) ? state(module) : .dimmed
    }

    private func start() {
        if let selection, let module = site.module(selection) {
            panelID = selection.panelId
            row = module.row
        } else {
            panelID = site.panels.first?.id ?? ""
            row = 1
        }
    }
}

struct StepCard: View {
    let steps: [String]

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            ForEach(Array(steps.enumerated()), id: \.offset) { offset, step in
                HStack(spacing: 12) {
                    Text("\(offset + 1)")
                        .font(.fio(.subheadline, .semibold))
                        .foregroundStyle(Color(.systemBackground))
                        .frame(width: 28, height: 28)
                        .background(Color.primary, in: Circle())
                    Text(step).font(.fio(.body))
                }
            }
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(
            Color(.secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
    }
}

struct SearchOrAddField: View {
    let prompt: String
    let suggestions: [String]
    let addLabel: (String) -> String
    let onPick: (String) -> Void

    @State private var text = ""
    @FocusState private var focused: Bool

    private var query: String { text.trimmingCharacters(in: .whitespacesAndNewlines) }
    private var matches: [String] { query.isEmpty ? [] : Suggest.matches(query, in: suggestions) }

    var body: some View {
        TextField(prompt, text: $text)
            .focused($focused)
            .submitLabel(.done)
            .onSubmit(submit)
        ForEach(matches, id: \.self) { name in
            Button {
                pick(name)
            } label: {
                HStack {
                    Text(name)
                    Spacer()
                    if name == matches.first {
                        Text("Return").font(.fio(.footnote)).foregroundStyle(.secondary)
                    }
                }
            }
            .tint(.primary)
        }
        if !query.isEmpty, !Suggest.isExact(query, in: matches) {
            Button {
                pick(query)
            } label: {
                Label(addLabel(query), systemImage: "plus")
            }
        }
    }

    private func submit() {
        guard !query.isEmpty else { return }
        pick(matches.first ?? query)
    }

    private func pick(_ name: String) {
        onPick(name)
        text = ""
        focused = true
    }
}
