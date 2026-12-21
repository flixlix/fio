import FioKit
import SwiftUI

struct StartView: View {
    @Environment(SiteEditor.self) private var editor
    @Environment(FlowNavigator.self) private var navigator

    @State private var home = ""
    @State private var panelName = ""
    @State private var roomID: String?
    @State private var panelID: String?
    @State private var choosingRoom = false
    @State private var loaded = false

    private var trimmedHome: String { home.trimmingCharacters(in: .whitespacesAndNewlines) }
    private var trimmedPanel: String { panelName.trimmingCharacters(in: .whitespacesAndNewlines) }

    var body: some View {
        Form {
            Section {
                LeadText(
                    "Describe the panel in about 2 minutes. Then switch the switches off one at a time and note what goes dark."
                )
            }
            Section("Home") {
                TextField("Name of your home", text: $home)
                    .textInputAutocapitalization(.words)
            }
            Section("What are you mapping first?") {
                choice("Electrical panel", detail: "Breakers, RCDs, main switch", selected: true)
                choice("Network cabinet", detail: "Patch ports, PoE · comes later", selected: false)
                    .disabled(true)
            }
            Section {
                TextField("Main panel", text: $panelName)
                    .textInputAutocapitalization(.sentences)
                Button {
                    choosingRoom = true
                } label: {
                    LabeledContent("Where is it?") {
                        Text(editor.site.room(id: roomID)?.name ?? "Optional")
                    }
                }
                .tint(.primary)
            } header: {
                Text("Panel")
            } footer: {
                Text("The room is optional.")
            }
        }
        .navigationTitle(editor.site.panels.isEmpty ? "New panel" : "Another panel")
        .flowChrome()
        .flowBottomBar {
            PrimaryButton("Continue", action: next)
                .disabled(trimmedHome.isEmpty || trimmedPanel.isEmpty)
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

    private func choice(_ title: String, detail: String, selected: Bool) -> some View {
        HStack {
            VStack(alignment: .leading, spacing: 2) {
                Text(title).font(.fio(.body, .medium))
                Text(detail).font(.fio(.footnote)).foregroundStyle(.secondary)
            }
            Spacer()
            if selected {
                Image(systemName: "checkmark").foregroundStyle(Color.fioAccent)
            }
        }
        .accessibilityElement(children: .combine)
        .accessibilityAddTraits(selected ? .isSelected : [])
    }

    private func load() {
        guard !loaded else { return }
        loaded = true
        home = editor.site.name
        let count = editor.site.panels.count
        panelName = count == 0 ? "Main panel" : "Panel \(Codes.panelLetter(at: count))"
    }

    private func next() {
        var ops: [SiteOp] = [.siteRename(name: trimmedHome)]
        let id: String
        if let panelID, editor.site.panel(id: panelID) != nil {
            id = panelID
            ops.append(.panelUpdate(panelId: id, patch: PanelPatch(name: trimmedPanel, roomId: .some(roomID))))
        } else {
            let panel = Panel(
                id: FioID.make("panel"), name: trimmedPanel, roomId: roomID, rowCount: 3, slotsPerRow: 12, switches: [])
            id = panel.id
            ops.append(.panelAdd(panel: panel))
        }
        guard editor.perform(ops) else { return }
        panelID = id
        if editor.isDraft { editor.commit() }
        navigator.push(.size(panelID: id))
    }
}

struct PanelSizeView: View {
    let panelID: String

    @Environment(SiteEditor.self) private var editor
    @Environment(FlowNavigator.self) private var navigator
    @State private var rows = 3
    @State private var slots = 12
    @State private var loaded = false

    var body: some View {
        Form {
            Section {
                LeadText(
                    "Count the rows of devices, then the slots in one row. A normal breaker is one slot wide (17.5 mm)."
                )
            }
            Section {
                Stepper(value: $rows, in: 1...12) {
                    LabeledContent("Rows", value: "\(rows)")
                }
                Stepper(value: $slots, in: 4...24) {
                    LabeledContent("Slots per row", value: "\(slots)")
                }
            } footer: {
                Text("Most home panels have 12 slots per row.")
            }
            Section("Preview") {
                SizePreview(rows: rows, slots: slots)
                    .listRowInsets(EdgeInsets(top: 12, leading: 12, bottom: 12, trailing: 12))
            }
        }
        .navigationTitle("Panel size")
        .flowChrome()
        .flowBottomBar {
            PrimaryButton("Next: what’s in each row", action: next)
        }
        .onAppear(perform: load)
    }

    private func load() {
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

    var body: some View {
        VStack(spacing: 4) {
            ForEach(1...rows, id: \.self) { _ in
                HStack(spacing: 2) {
                    ForEach(0..<slots, id: \.self) { _ in
                        RoundedRectangle(cornerRadius: 2, style: .continuous)
                            .fill(Color(.systemBackground))
                            .frame(height: 14)
                    }
                }
                .padding(4)
                .background(Color(.tertiarySystemFill), in: RoundedRectangle(cornerRadius: 6, style: .continuous))
            }
        }
        .animation(.snappy, value: rows)
        .animation(.snappy, value: slots)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(plural(rows, "row")) of \(slots) slots")
    }
}
