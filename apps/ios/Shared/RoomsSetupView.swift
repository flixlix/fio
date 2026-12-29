import FioKit
import SwiftUI

struct RoomsSetupView: View {
    var isLastStep = false

    @Environment(AppModel.self) private var model
    @Environment(SiteEditor.self) private var editor
    @Environment(FlowNavigator.self) private var navigator

    @State private var renamingFloorID: String?
    @State private var addingFloor = false
    @State private var floorName = ""
    @State private var typed: [String: String] = [:]

    var body: some View {
        Form {
            LeadSection("Which rooms do you have? You can add more later.")
            ForEach(editor.site.floors) { floor in
                Section {
                    ForEach(floor.rooms) { room in
                        Text(room.name).deleteDisabled(roomsInUse.contains(room.id))
                    }
                    .onDelete { offsets in
                        let ids = offsets.map { floor.rooms[$0].id }
                        editor.perform(ids.map { SiteOp.roomRemove(roomId: $0) })
                    }
                    AddRoomField(
                        suggestions: suggestions(for: floor),
                        text: Binding(get: { typed[floor.id] ?? "" }, set: { typed[floor.id] = $0 })
                    ) { add($0, to: floor) }
                } header: {
                    if editor.site.floors.count > 1 {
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
            if isLastStep {
                PrimaryButton("Done") {
                    addTyped()
                    navigator.leave(model)
                }
            } else {
                PrimaryButton(editor.site.roomNames.isEmpty && !hasTyped ? "Skip" : "Continue") {
                    addTyped()
                    navigator.push(.choose)
                }
            }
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

    private var hasTyped: Bool { typed.values.contains { !trim($0).isEmpty } }

    private func trim(_ text: String) -> String { text.trimmingCharacters(in: .whitespacesAndNewlines) }

    private func add(_ name: String, to floor: Floor) {
        if !Suggest.isExact(name, in: floor.rooms.map(\.name)) { editor.addRoom(named: name, toFloor: floor.id) }
    }

    private func addTyped() {
        for floor in editor.site.floors {
            let name = trim(typed[floor.id] ?? "")
            if !name.isEmpty { add(name, to: floor) }
        }
        typed = [:]
    }

    private var roomsInUse: Set<String> {
        Set(editor.site.panels.flatMap(\.switches).flatMap(\.things).compactMap(\.roomId))
    }

    private func suggestions(for floor: Floor) -> [String] {
        let here = Set(floor.rooms.map { FioText.normalize($0.name) })
        return editor.site.roomNames.filter { !here.contains(FioText.normalize($0)) }
    }
}
