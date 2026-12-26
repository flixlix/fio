import FioKit
import SwiftUI

struct AnswerView: View {
    let switchID: String
    var thingIDs: [String] = []

    @Environment(AppModel.self) private var model

    var body: some View {
        SiteContent { index in
            if let sw = index.sw(id: switchID), let panel = index.panel(of: sw) {
                ScrollView {
                    VStack(alignment: .leading, spacing: 28) {
                        VStack(alignment: .leading, spacing: 6) {
                            let eyebrow = eyebrow(sw, index)
                            if !eyebrow.isEmpty {
                                Text(eyebrow).font(.fio(.body)).foregroundStyle(.secondary)
                            }
                            Text(sw.code).fioHeading(.largeTitle)
                            Text(Position.sentence(sw, in: panel, panelCount: index.site.panels.count))
                                .font(.fio(.title3))
                        }
                        RowStrip(panel: panel, row: sw.row, state: { $0.id == sw.id ? .off : .todo }, focus: sw.id)
                            .allowsHitTesting(false)
                            .accessibilityHidden(true)
                        LabelSection(sw: sw)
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
        .navigationTitle("")
        .navigationBarTitleDisplayMode(.inline)
        .toolbarBackground(Color(.systemBackground), for: .navigationBar)
        .toolbarBackground(.visible, for: .navigationBar)
        .toolbar { ShareSiteLinkButton(route: .sw(switchID)) }
    }

    @ViewBuilder
    private func details(_ sw: Switch, _ panel: Panel, _ index: SiteIndex) -> some View {
        if sw.type == .main { Text("Cuts power to everything on this panel.").font(.fio(.body)) }
        if index.mapsThings(sw) {
            if let moved = sw.things.first(where: { $0.id == model.movedThingID }) {
                MovedNote(name: moved.name, code: sw.code)
                    .onDisappear { model.movedThingID = nil }
            }
            if sw.things.isEmpty {
                NothingOnSwitch(sw: sw, panelID: panel.id, siteID: index.site.id)
            } else {
                ThingList(
                    title: thingIDs.isEmpty ? "Turns off" : "Also turns off",
                    things: sw.things.filter { !thingIDs.contains($0.id) },
                    roomID: sw.things.first { thingIDs.contains($0.id) }?.roomId, index: index)
                MoveThing(
                    sw: sw, panel: panel,
                    things: thingIDs.isEmpty ? sw.things : sw.things.filter { thingIDs.contains($0.id) },
                    index: index)
            }
            SafetyNote()
        }
        FeedSections(sw: sw, panelID: panel.id, index: index)
        TypeSection(sw: sw, panelID: panel.id)
        if sw.type == .main { SafetyNote() }
    }

    private func eyebrow(_ sw: Switch, _ index: SiteIndex) -> String {
        let picked = sw.things.filter { thingIDs.contains($0.id) }
        guard let first = picked.first else {
            let hint = sw.type == .rcd ? "the one with the test button" : ""
            return [sw.type.name, hint, sw.rating].filter { !$0.isEmpty }
                .joined(separator: " · ")
        }
        guard let room = index.roomName(first.roomId), picked.allSatisfy({ $0.roomId == first.roomId }) else {
            return Lookup.join(picked.map(\.name))
        }
        return "\(Lookup.join(picked.map { ShortName.of($0.name, in: room) })) · \(room)"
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

private struct ThingList: View {
    let title: String
    let things: [Thing]
    let roomID: String?
    let index: SiteIndex

    var body: some View {
        if things.isEmpty {
            Text("Nothing else recorded.").foregroundStyle(.secondary)
        } else {
            let groups = index.thingsByRoom(things)
            VStack(alignment: .leading, spacing: 16) {
                Text(title).font(.fio(.headline, .semibold))
                ForEach(groups) { group in
                    VStack(alignment: .leading, spacing: 6) {
                        if groups.count > 1 || group.id != roomID {
                            Text(group.room ?? "No room").font(.fio(.subheadline)).foregroundStyle(.secondary)
                        }
                        ForEach(group.things) { Text($0.name) }
                    }
                }
            }
        }
    }
}

private struct NothingOnSwitch: View {
    @Environment(AppModel.self) private var model
    let sw: Switch
    let panelID: String
    let siteID: SiteID

    private var note: String {
        if sw.isNothingFound { return "Nobody knows yet what it turns off." }
        return sw.isSpare ? "Nothing is on it." : "Nothing recorded on it yet."
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text(note)
                .foregroundStyle(.secondary)
            if !model.usesSingleStack {
                Button("Find out what it turns off") {
                    model.flow = .mapNext(siteID, SwitchRef(panelId: panelID, switchId: sw.id))
                }
                .font(.fio(.body, .medium))
            }
        }
    }
}
