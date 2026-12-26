import FioKit
import SwiftUI

struct EditLabelsView: View {
    let site: Site

    @Environment(AppModel.self) private var model
    @Environment(Account.self) private var account
    @Environment(\.dismiss) private var dismiss

    @State private var edits: LabelEdits
    @State private var before: LabelEdits?
    @State private var translating: Task<Void, Never>?
    @State private var waitingFor: String?
    @State private var problem: String?
    @State private var asksToLeave = false
    @FocusState private var focused: String?

    init(site: Site) {
        self.site = site
        _edits = State(initialValue: LabelEdits(site))
    }

    private var isChanged: Bool { !edits.ops.isEmpty }

    var body: some View {
        NavigationStack {
            List {
                ForEach(site.panels) { panel in
                    ForEach(PanelLayout(panel).rows.filter { !$0.switches.isEmpty }) { row in
                        Section(title(of: row, in: panel)) {
                            ForEach(row.switches) { placed in
                                LabelRow(
                                    sw: placed.sw, isChanged: edits.isChanged(placed.sw),
                                    text: $edits[placed.sw], focused: $focused, onNext: { goOn(from: placed.sw) })
                            }
                        }
                    }
                }
            }
            .listStyle(.insetGrouped)
            .disabled(translating != nil)
            .scrollDismissesKeyboard(.interactively)
            .safeAreaInset(edge: .bottom) { if focused == nil { tools } }
            .navigationTitle("Edit labels")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { if isChanged { asksToLeave = true } else { dismiss() } }
                        .confirmationDialog(
                            "Leave without saving?", isPresented: $asksToLeave, titleVisibility: .visible
                        ) {
                            Button("Leave", role: .destructive) { dismiss() }
                            Button("Keep editing", role: .cancel) {}
                        }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Save", action: save).disabled(!isChanged || translating != nil)
                }
            }
        }
        .interactiveDismissDisabled(isChanged)
        .alert(
            problem ?? "", isPresented: Binding(get: { problem != nil }, set: { if !$0 { problem = nil } })
        ) {
            Button("OK", role: .cancel) {}
        }
        .sheet(isPresented: Binding(get: { waitingFor != nil }, set: { if !$0 { waitingFor = nil } })) {
            AccountView()
                .environment(model)
                .environment(account)
                .font(.fio(.body))
        }
        .onChange(of: account.canRead) { _, canRead in
            guard canRead, let language = waitingFor else { return }
            waitingFor = nil
            translate(to: language)
        }
        .onDisappear { translating?.cancel() }
    }

    private var tools: some View {
        HStack(spacing: 12) {
            if translating != nil {
                ProgressView()
                Text("Translating…").foregroundStyle(.secondary)
            } else {
                Button("Capitalize") { change { $0.capitalize() } }
                Menu("Translate") {
                    Section("fio sends the labels to Claude, made by Anthropic") {
                        LanguageButtons(onPick: translate)
                    }
                }
                .disabled(edits.toTranslate.isEmpty)
                if let before {
                    Spacer()
                    Button("Undo") {
                        edits = before
                        self.before = nil
                    }
                }
            }
        }
        .font(.fio(.body, .medium))
        .buttonStyle(.bordered)
        .controlSize(.large)
        .frame(maxWidth: .infinity, minHeight: 50, alignment: .leading)
        .padding(.horizontal, 16)
        .padding(.vertical, 8)
        .background(.bar)
    }

    private func title(of row: PanelRow, in panel: Panel) -> String {
        site.panels.count > 1 ? "\(panel.name), row \(row.number)" : "Row \(row.number)"
    }

    private func goOn(from sw: Switch) {
        let all = site.panels.flatMap { PanelLayout($0).rows.flatMap(\.switches) }
        let next = all.firstIndex { $0.id == sw.id }.map { $0 + 1 }
        focused = next.flatMap { all.indices.contains($0) ? all[$0].id : nil }
    }

    private func change(_ action: (inout LabelEdits) -> Void) {
        var changed = edits
        action(&changed)
        guard changed.ops != edits.ops else { return }
        before = edits
        withAnimation(.fioSettle) { edits = changed }
    }

    private func translate(to language: String) {
        guard account.canRead else {
            waitingFor = language
            return
        }
        let labels = edits.toTranslate
        translating = Task {
            defer { translating = nil }
            do {
                let found = try await account.translate(labels, to: language)
                guard !Task.isCancelled else { return }
                if labels.allSatisfy({ found[$0] == $0 }) {
                    problem = "Nothing to translate. The labels are already in \(LanguageButtons.name(of: language))."
                }
                change { $0.translate(with: found) }
            } catch FioAPIError.signedOut {
                waitingFor = language
            } catch {
                problem = Task.isCancelled ? nil : error.localizedDescription
            }
        }
    }

    private func save() {
        Task {
            if await model.perform(edits.ops) {
                dismiss()
            } else {
                problem = "That didn’t save. Try again."
            }
        }
    }
}

private struct LabelRow: View {
    let sw: Switch
    let isChanged: Bool
    @Binding var text: String
    let focused: FocusState<String?>.Binding
    let onNext: () -> Void

    var body: some View {
        HStack(alignment: .firstTextBaseline, spacing: 12) {
            Text(sw.code)
                .font(.fio(.body, .semibold, mono: true))
                .frame(minWidth: 40, alignment: .leading)
            VStack(alignment: .leading, spacing: 2) {
                TextField("No label", text: $text)
                    .textInputAutocapitalization(.sentences)
                    .submitLabel(.next)
                    .onSubmit(onNext)
                    .focused(focused, equals: sw.id)
                    .accessibilityLabel("Label of \(sw.code)")
                if isChanged, !sw.label.isEmpty {
                    Text(sw.label)
                        .font(.fio(.footnote))
                        .foregroundStyle(.secondary)
                        .accessibilityLabel("Was \(sw.label)")
                }
            }
        }
    }
}

private struct LanguageButtons: View {
    let onPick: (String) -> Void

    private static let preferred = LabelLanguage.preferred(from: Locale.preferredLanguages)
    private static let others = LabelLanguage.codes.filter { !preferred.contains($0) }
        .sorted { name(of: $0) < name(of: $1) }

    var body: some View {
        ForEach(Self.preferred + Self.others, id: \.self) { code in
            Button(Self.name(of: code)) { onPick(code) }
        }
    }

    static func name(of code: String) -> String {
        Locale.current.localizedString(forLanguageCode: code) ?? code
    }
}
