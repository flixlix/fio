import FioKit
import SwiftUI

struct StartView: View {
    @Environment(SiteEditor.self) private var editor
    @Environment(FlowNavigator.self) private var navigator

    @State private var home = ""
    @State private var panelName = ""
    @State private var letter = ""
    @State private var roomID: String?
    @State private var panelID: String?
    @State private var choosingRoom = false
    @State private var isNewHome = true
    @State private var loaded = false

    private var trimmedHome: String { home.trimmingCharacters(in: .whitespacesAndNewlines) }
    private var isFirstPanel: Bool { editor.site.panels.allSatisfy { $0.id == panelID } }
    private var chosenPanelName: String {
        let typed = panelName.trimmingCharacters(in: .whitespacesAndNewlines)
        return typed.isEmpty ? "Panel \(letter)" : typed
    }

    var body: some View {
        Form {
            Section("What’s this place called?") {
                TextField("Home, office, cabin…", text: $home)
                    .textInputAutocapitalization(.words)
            }
            Section("Which panel is it?") {
                TextField("Top floor, garage… (optional)", text: $panelName)
                    .textInputAutocapitalization(.sentences)
                LetterPicker(choices: editor.site.letterChoices(forPanel: panelID), letter: $letter)
                if !isFirstPanel {
                    Button {
                        choosingRoom = true
                    } label: {
                        LabeledContent("Room") {
                            Text(editor.site.room(id: roomID)?.name ?? "Optional")
                        }
                    }
                    .tint(.primary)
                }
            }
        }
        .navigationTitle(isNewHome ? "New home" : isFirstPanel ? "Set up a panel" : "Another panel")
        .flowChrome()
        .flowBottomBar {
            PrimaryButton("Continue", action: next)
                .disabled(trimmedHome.isEmpty)
            if editor.isDraft {
                SecondaryButton("Map just one thing") { navigator.push(.oneThing) }
            }
        }
        .sheet(isPresented: $choosingRoom) {
            RoomPicker(
                site: editor.site,
                current: roomID,
                onPick: { roomID = $0 },
                onAdd: { roomID = editor.addRoom(named: $0) }
            )
        }
        .onAppear(perform: load)
    }

    private func load() {
        guard !loaded else { return }
        loaded = true
        home = editor.site.name
        isNewHome = editor.isDraft
        letter = editor.site.letter(ofPanel: nil)
    }

    private func next() {
        var ops: [SiteOp] = [.siteRename(name: trimmedHome)]
        let id: String
        if let panelID, let panel = editor.site.panel(id: panelID) {
            id = panelID
            ops.append(.panelUpdate(panelId: id, patch: PanelPatch(name: chosenPanelName, roomId: .some(roomID))))
            ops += panel.opsToUse(letter: letter)
        } else {
            let panel = Panel(
                id: FioID.make("panel"), name: chosenPanelName, roomId: roomID, rowCount: 3, slotsPerRow: 12,
                switches: [])
            id = panel.id
            ops.append(.panelAdd(panel: panel))
        }
        guard editor.perform(ops) else { return }
        panelID = id
        editor.letters[id] = letter
        if editor.isDraft { editor.commit() }
        navigator.push(.size(panelID: id))
    }
}

struct PanelSizeView: View {
    let panelID: String

    @Environment(\.photoSteps) private var photoSteps
    @Environment(SiteEditor.self) private var editor
    @Environment(FlowNavigator.self) private var navigator
    @State private var rows = 3
    @State private var slots = 12
    @State private var loaded = false

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 24) {
                Text("Count the rows, then the slots in one row. A normal breaker takes one slot.")
                    .font(.fio(.callout))
                    .foregroundStyle(.secondary)
                VStack(spacing: 12) {
                    Stepper(value: $rows, in: 1...12) {
                        LabeledContent("Rows", value: "\(rows)")
                    }
                    Divider()
                    Stepper(value: $slots, in: 4...24) {
                        LabeledContent("Slots per row", value: "\(slots)")
                    }
                }
                .padding(16)
                .background(
                    Color(.secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 26, style: .continuous)
                )
                SizePreview(rows: rows, slots: slots)
            }
            .padding(.horizontal, 16)
            .padding(.vertical, 20)
        }
        .background(Color(.systemGroupedBackground))
        .navigationTitle("Panel size")
        .flowChrome()
        .flowBottomBar {
            PrimaryButton("Continue", action: next)
            if photoSteps != nil, isBlank {
                SecondaryButton("Use a photo instead") { navigator.push(.photo(panelID: panelID)) }
            }
        }
        .onAppear(perform: load)
    }

    private var isBlank: Bool {
        editor.site.panel(id: panelID)?.switches.allSatisfy { $0.things.isEmpty && $0.label.isEmpty } ?? false
    }

    private func load() {
        editor.dropCheck()
        guard !loaded, let panel = editor.site.panel(id: panelID) else { return }
        loaded = true
        rows = min(12, max(1, panel.rowCount))
        slots = min(24, max(4, panel.slotsPerRow))
    }

    private func next() {
        guard editor.perform(.panelUpdate(panelId: panelID, patch: PanelPatch(rowCount: rows, slotsPerRow: slots)))
        else { return }
        navigator.push(.fill(panelID: panelID, row: 1))
    }
}

private struct SizePreview: View {
    let rows: Int
    let slots: Int

    private let gap: CGFloat = 4
    private var slotHeight: CGFloat { rows > 5 ? 18 : 32 }

    var body: some View {
        VStack(spacing: gap) {
            ForEach(1...rows, id: \.self) { _ in
                HStack(spacing: gap) {
                    ForEach(0..<slots, id: \.self) { _ in
                        RoundedRectangle(cornerRadius: 3, style: .continuous)
                            .fill(Color(.systemFill))
                            .frame(height: slotHeight)
                    }
                }
            }
        }
        .animation(.snappy, value: rows)
        .animation(.snappy, value: slots)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(plural(rows, "row")) of \(slots) slots")
    }
}
