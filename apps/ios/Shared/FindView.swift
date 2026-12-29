import FioKit
import SwiftUI

struct FindView: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        @Bindable var model = model
        SiteContent { index in
            List {
                if model.query.trimmingCharacters(in: .whitespaces).isEmpty {
                    start(index)
                } else {
                    SearchAnswers(query: model.query, index: index)
                }
            }
            .listStyle(.insetGrouped)
        }
        .navigationTitle(model.index?.site.name ?? "fio")
        .searchable(
            text: $model.query, isPresented: $model.isSearching, placement: .navigationBarDrawer(displayMode: .always),
            prompt: "Light, socket, room or switch"
        )
        .autocorrectionDisabled()
        .textInputAutocapitalization(.never)
    }

    @ViewBuilder
    private func start(_ index: SiteIndex) -> some View {
        let canAdd = !model.usesSingleStack && !index.switches.isEmpty
        if index.entries.isEmpty, index.site.roomNames.isEmpty || !canAdd {
            NothingMapped(index: index)
        }
        ForEach(index.site.floors) { floor in
            let rooms = floor.rooms.compactMap { index.contents(ofRoom: $0.id) }.filter {
                canAdd || !$0.breakers.isEmpty
            }
            if !rooms.isEmpty {
                Section {
                    ForEach(rooms, id: \.room.id) { contents in
                        if contents.breakers.isEmpty {
                            EmptyRoomRow(room: contents.room, siteID: index.site.id)
                        } else {
                            NavigationLink(value: Route.room(contents.room.id)) {
                                CodeRow(
                                    title: contents.room.name,
                                    code: contents.breakers.map(\.sw.code).joined(separator: ", "))
                            }
                        }
                    }
                } header: {
                    if index.site.floors.count > 1 { Text(floor.name) }
                }
            }
        }
        let loose = index.switches.flatMap { sw in
            sw.things.filter { index.room(id: $0.roomId) == nil }.map { (sw, $0) }
        }
        if !loose.isEmpty {
            Section("Not in a room") {
                ForEach(loose, id: \.1.id) { sw, thing in
                    ThingLink(sw: sw, thing: thing)
                }
            }
        }
        if canAdd {
            Section {
                Button("Add a room", systemImage: "plus") { model.flow = .rooms(index.site.id) }
            }
        }
        if model.usesSingleStack, !index.site.panels.isEmpty {
            Section {
                NavigationLink("Look at the panel", value: Route.panel)
                NavigationLink("The power is out", value: Route.powerOut)
            }
        }
    }
}

private struct EmptyRoomRow: View {
    @Environment(AppModel.self) private var model
    let room: Room
    let siteID: SiteID

    @Environment(\.dynamicTypeSize) private var typeSize

    private var layout: AnyLayout {
        typeSize.isAccessibilitySize
            ? AnyLayout(VStackLayout(alignment: .leading, spacing: 4)) : AnyLayout(HStackLayout(spacing: 12))
    }

    var body: some View {
        Button {
            model.flow = .addThing(siteID, roomID: room.id)
        } label: {
            layout {
                Text(room.name).foregroundStyle(Color.primary)
                if !typeSize.isAccessibilitySize { Spacer(minLength: 8) }
                Text("Add a device").font(.fio(.subheadline, .medium))
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .contentShape(Rectangle())
        }
        .accessibilityLabel("\(room.name), add a device")
    }
}

private struct NothingMapped: View {
    @Environment(AppModel.self) private var model
    let index: SiteIndex

    var body: some View {
        ContentUnavailableView {
            Label("Nothing in your rooms yet", systemImage: "lightbulb")
        } description: {
            Text("Switch one switch off and note what stops. Then you find it here, room by room.")
        } actions: {
            if !model.usesSingleStack {
                Button(index.site.panels.isEmpty ? "Set up a panel" : "Start mapping") {
                    model.flow = index.site.panels.isEmpty ? .setup(index.site.id) : .mapping(index.site.id)
                }
                .buttonStyle(.borderedProminent)
            }
        }
        .listRowBackground(Color.clear)
    }
}

struct ThingLink: View {
    let sw: Switch
    let thing: Thing
    var shortName: String?

    var body: some View {
        NavigationLink(value: Route.answer(switchID: sw.id, thingIDs: [thing.id])) {
            HStack {
                ThingLabel(name: shortName ?? thing.name, symbol: thing.kind.symbol)
                Spacer(minLength: 8)
                Text(sw.code)
                    .font(.fio(.subheadline, .medium, mono: true))
                    .foregroundStyle(.secondary)
            }
        }
    }
}

struct SiteContent<Content: View>: View {
    @Environment(AppModel.self) private var model
    @ViewBuilder var content: (SiteIndex) -> Content

    var body: some View {
        if let index = model.index {
            content(index)
        } else if let error = model.loadError {
            ContentUnavailableView(
                "Couldn't load this home", systemImage: "exclamationmark.triangle", description: Text(error))
        } else if model.hasStarted, model.sites.isEmpty {
            ContentUnavailableView {
                Label("Nothing here yet", systemImage: "house")
            } actions: {
                if !model.usesSingleStack {
                    Button("Set up your panel") { model.flow = .setup(nil) }
                        .buttonStyle(.borderedProminent)
                }
            }
        } else {
            ProgressView()
        }
    }
}
