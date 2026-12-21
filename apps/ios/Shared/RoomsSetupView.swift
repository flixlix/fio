import FioKit
import SwiftUI

struct RoomsSetupView: View {
    @Environment(SiteEditor.self) private var editor
    @Environment(FlowNavigator.self) private var navigator

    @State private var renamingFloorID: String?
    @State private var addingFloor = false
    @State private var floorName = ""

    var body: some View {
        Form {
            Section {
                LeadText(
                    "Which rooms are there? Only rooms with lights, sockets or appliances. Type to search, or add your own name. You can skip this."
                )
            }
            ForEach(editor.site.floors) { floor in
                Section {
                    ForEach(floor.rooms) { room in
                        Text(room.name)
                    }
                    .onDelete { offsets in
                        let ids = offsets.map { floor.rooms[$0].id }
                        editor.perform(ids.map { SiteOp.roomRemove(roomId: $0) })
                    }
                    SearchOrAddField(
                        prompt: "Add a room",
                        suggestions: suggestions(for: floor),
                        addLabel: { "Add “\($0)” as a room" },
                        onPick: { editor.addRoom(named: $0, toFloor: floor.id) }
                    )
                } header: {
                    HStack {
                        Text(floor.name)
                        Spacer()
                        Button("Rename") {
                            floorName = floor.name
                            renamingFloorID = floor.id
                        }
                        .font(.fio(.footnote, .medium))
                        .textCase(nil)
                    }
                }
            }
            Section {
                Button {
                    floorName = ""
                    addingFloor = true
                } label: {
                    Label("Add a floor", systemImage: "plus")
                }
            }
        }
        .navigationTitle("Rooms")
        .navigationBarTitleDisplayMode(.inline)
        .flowChrome()
        .flowBottomBar {
            PrimaryButton("Start mapping") { navigator.push(.choose) }
        }
        .alert(
            "Rename floor",
            isPresented: Binding(get: { renamingFloorID != nil }, set: { if !$0 { renamingFloorID = nil } })
        ) {
            TextField("Name", text: $floorName)
            Button("Save") {
                let name = floorName.trimmingCharacters(in: .whitespacesAndNewlines)
                if let id = renamingFloorID, !name.isEmpty { editor.perform(.floorRename(floorId: id, name: name)) }
                renamingFloorID = nil
            }
            Button("Cancel", role: .cancel) { renamingFloorID = nil }
        }
        .alert("Add a floor", isPresented: $addingFloor) {
            TextField("Name", text: $floorName)
            Button("Add") {
                let name = floorName.trimmingCharacters(in: .whitespacesAndNewlines)
                if !name.isEmpty {
                    editor.perform(.floorAdd(floor: Floor(id: FioID.make("floor"), name: name, rooms: [])))
                }
            }
            Button("Cancel", role: .cancel) {}
        }
        .onAppear { editor.ensureFloor() }
    }

    private func suggestions(for floor: Floor) -> [String] {
        let here = Set(floor.rooms.map { FioText.normalize($0.name) })
        return editor.site.roomNames.filter { !here.contains(FioText.normalize($0)) }
    }
}

struct ChooseWayView: View {
    var celebratesSetup = false

    @Environment(SiteEditor.self) private var editor
    @Environment(FlowNavigator.self) private var navigator

    var body: some View {
        let progress = editor.progress
        let total = progress.totalCount()
        let mapped = progress.mappedCount()
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                if mapped > 0 {
                    ProgressHeader(
                        title: "\(mapped) of \(total) switches mapped", detail: "\(total - mapped) to go",
                        value: Double(mapped) / Double(max(1, total)))
                } else if let panel = editor.site.panels.last {
                    ReadyNote(text: "\(panel.name) is ready", celebrates: celebratesSetup)
                }
                Text("How do you want to find out what each switch does?")
                    .fioHeading(.title2)

                if total == 0 {
                    Text("This panel has no switches yet. Add them on the Panel tab first.")
                        .font(.fio(.callout))
                        .foregroundStyle(.secondary)
                } else {
                    WayCard(
                        title: "Start at the panel",
                        text:
                            "Switch one switch off, walk around and note everything that went dark. Then the next one.",
                        tag: "Best for the whole home · easier with two",
                        symbol: "square.grid.3x2"
                    ) { navigator.push(.nextSwitch(nil)) }
                    WayCard(
                        title: "Start at a socket or light",
                        text: "Pick one thing, then flip switches one at a time until it goes off.",
                        tag: "Best alone · or when you need one answer now",
                        symbol: "lightbulb"
                    ) { navigator.push(.name(nil)) }
                    Text("You can switch between the two any time. Everything you find is saved on this phone.")
                        .font(.fio(.footnote))
                        .foregroundStyle(.secondary)
                    if mapped > 0 {
                        Button("See what’s left") { navigator.push(.review) }
                            .font(.fio(.body, .medium))
                    }
                }
            }
            .padding(20)
        }
        .background(Color(.systemGroupedBackground))
        .navigationTitle("Map the switches")
        .navigationBarTitleDisplayMode(.inline)
        .flowChrome()
    }
}

private struct ReadyNote: View {
    let text: String
    let celebrates: Bool

    @State private var shown = false

    var body: some View {
        DoneNote(text: text, celebrates: shown)
            .font(.fio(.subheadline, .medium))
            .foregroundStyle(.secondary)
            .onAppear { if celebrates { shown = true } }
    }
}

private struct WayCard: View {
    let title: String
    let text: String
    let tag: String
    let symbol: String
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            VStack(alignment: .leading, spacing: 10) {
                HStack {
                    Image(systemName: symbol).foregroundStyle(Color.fioAccent)
                    Text(title).font(.fio(.title3, .semibold))
                    Spacer()
                    Image(systemName: "chevron.right").foregroundStyle(.tertiary)
                }
                Text(text).font(.fio(.body)).foregroundStyle(.secondary)
                Text(tag)
                    .font(.fio(.footnote, .medium))
                    .padding(.horizontal, 10)
                    .padding(.vertical, 6)
                    .background(Color(.tertiarySystemFill), in: Capsule())
            }
            .multilineTextAlignment(.leading)
            .padding(18)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(
                Color(.secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 18, style: .continuous))
        }
        .buttonStyle(ShrinkOnPress())
    }
}
