import FioKit
import SwiftUI

struct AnswerView: View {
    let switchID: String
    var thingIDs: [String] = []

    @Environment(AppModel.self) private var model
    @State private var isEditing = false

    var body: some View {
        SiteContent { index in
            if let sw = index.sw(id: switchID), let panel = index.panel(of: sw) {
                ScrollView {
                    VStack(alignment: .leading, spacing: 28) {
                        VStack(alignment: .leading, spacing: 6) {
                            if let room = room(sw, index) {
                                Text(room).font(.fio(.body)).foregroundStyle(.secondary)
                            }
                            Text(title(sw, index)).fioHeading(.largeTitle)
                            if !picked(sw).isEmpty {
                                Text("Switch off \(sw.label.isEmpty ? sw.code : sw.label)")
                                    .font(.fio(.title3, .medium))
                            }
                            Text(Position.sentence(sw, in: panel, panelCount: index.site.panels.count))
                                .font(.fio(.title3))
                            Text([sw.code, sw.rating].filter { !$0.isEmpty }.joined(separator: " · "))
                                .font(.fio(.subheadline, .medium, mono: true))
                                .foregroundStyle(.secondary)
                        }
                        RowStrip(panel: panel, row: sw.row, state: { $0.id == sw.id ? .off : .todo }, focus: sw.id)
                            .allowsHitTesting(false)
                            .accessibilityHidden(true)
                        if isEditing { LabelSection(sw: sw) }
                        details(sw, panel, index)
                    }
                    .padding(20)
                }
                .id(sw.id)
                .background(Color(.systemBackground))
            } else {
                ContentUnavailableView("Not on this panel", systemImage: "questionmark.square.dashed")
            }
        }
        .onAppear {
            guard model.addedSwitchID == switchID else { return }
            isEditing = true
            model.addedSwitchID = nil
        }
        .navigationTitle("")
        .navigationBarTitleDisplayMode(.inline)
        .toolbarBackground(Color(.systemBackground), for: .navigationBar)
        .toolbarBackground(.visible, for: .navigationBar)
        .toolbar {
            ShareSiteLinkButton(route: .sw(switchID))
            if !model.usesSingleStack {
                Button(isEditing ? "Done" : "Edit") { isEditing.toggle() }
            }
        }
    }

    @ViewBuilder
    private func details(_ sw: Switch, _ panel: Panel, _ index: SiteIndex) -> some View {
        if sw.type == .main { Text("Turns off everything on this panel.").font(.fio(.body)) }
        if sw.type == .rcd { Text("It’s the one with the test button.").font(.fio(.body)) }
        if index.mapsThings(sw) {
            if let moved = sw.things.first(where: { $0.id == model.movedThingID }) {
                MovedNote(name: moved.name, code: sw.code)
                    .onDisappear { model.movedThingID = nil }
            }
            if sw.things.isEmpty {
                NothingOnSwitch(sw: sw, panelID: panel.id, siteID: index.site.id)
            } else {
                let picked = picked(sw)
                let hidden = isEditing ? [] : picked
                ThingList(
                    title: hidden.isEmpty ? "Turns off" : "Also turns off",
                    things: sw.things.filter { !hidden.contains($0) },
                    roomID: hidden.first?.roomId, index: index, isEditing: isEditing)
                if isEditing {
                    MoveThing(sw: sw, panel: panel, things: picked.isEmpty ? sw.things : picked, index: index)
                }
            }
            SafetyNote()
        }
        FeedSections(sw: sw, panelID: panel.id, index: index, isEditing: isEditing)
        if isEditing {
            TypeSection(sw: sw, panelID: panel.id)
            SwitchDetailsSection(sw: sw, panel: panel)
            SwitchPlaceSection(sw: sw, panel: panel)
        }
        if sw.type == .main { SafetyNote() }
    }

    private func picked(_ sw: Switch) -> [Thing] { sw.things.filter { thingIDs.contains($0.id) } }

    private func title(_ sw: Switch, _ index: SiteIndex) -> String {
        let picked = picked(sw)
        return picked.isEmpty ? index.title(of: sw) : Lookup.join(picked.map(\.name))
    }

    private func room(_ sw: Switch, _ index: SiteIndex) -> String? {
        let picked = picked(sw)
        guard let room = index.roomName(picked.first?.roomId), picked.allSatisfy({ $0.roomId == picked[0].roomId })
        else { return nil }
        return picked.contains { ShortName.of($0.name, in: room) == $0.name } ? room : nil
    }
}

private struct MovedNote: View {
    let name: String
    let code: String

    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text("\(name) is on \(code) now.").font(.fio(.headline, .semibold))
            Text("Leave \(code) off while you work.")
        }
    }
}

private struct NothingOnSwitch: View {
    @Environment(AppModel.self) private var model
    let sw: Switch
    let panelID: String
    let siteID: SiteID

    private var note: String {
        if sw.isNothingFound || sw.label.isEmpty { return "Nobody knows yet what it turns off." }
        if sw.isSpare { return "Nothing is on it." }
        return model.wasTried(sw)
            ? "This is the label on the panel. Nobody knows yet what it turns off."
            : "This is the label on the panel. Nobody has tried it yet."
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text(note)
                .foregroundStyle(.secondary)
            if !model.usesSingleStack {
                Button("Try it and note what stops") {
                    model.flow = .mapNext(siteID, SwitchRef(panelId: panelID, switchId: sw.id))
                }
                .font(.fio(.body, .medium))
            }
        }
    }
}
