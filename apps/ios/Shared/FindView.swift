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
            text: $model.query, placement: .navigationBarDrawer(displayMode: .always),
            prompt: "Light, socket, room or switch"
        )
        .autocorrectionDisabled()
        .textInputAutocapitalization(.never)
    }

    @ViewBuilder
    private func start(_ index: SiteIndex) -> some View {
        if index.entries.isEmpty, index.named.isEmpty {
            NothingMapped(index: index)
        }
        if !index.site.panels.isEmpty {
            Section {
                NavigationLink(value: Route.powerOut) {
                    Label("The power is out", systemImage: "bolt.slash")
                }
            }
        }
        ForEach(index.site.floors) { floor in
            let rooms = floor.rooms.filter { index.contents(ofRoom: $0.id)?.breakers.isEmpty == false }
            if !rooms.isEmpty {
                Section(index.site.floors.count > 1 ? floor.name : "Rooms") {
                    ForEach(rooms) { room in
                        NavigationLink(room.name, value: Route.room(room.id))
                    }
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
        if !index.named.isEmpty {
            Section {
                ForEach(index.named) { sw in
                    NavigationLink(value: Route.sw(sw.id)) {
                        LabeledContent(sw.label) {
                            Text(sw.code).font(.fio(.body, .semibold, mono: true)).foregroundStyle(.primary)
                        }
                    }
                }
            } header: {
                HStack {
                    Text("Named on the panel")
                    Spacer()
                    if !model.usesSingleStack {
                        Button("Edit") { model.editsLabels = true }
                            .font(.fio(.body, .medium))
                            .textCase(nil)
                            .accessibilityLabel("Edit all labels")
                    }
                }
            }
        }
        if model.usesSingleStack, !index.site.panels.isEmpty {
            Section {
                NavigationLink("Look at the panel", value: Route.panel)
            }
        }
    }
}

private struct NothingMapped: View {
    @Environment(AppModel.self) private var model
    let index: SiteIndex

    var body: some View {
        ContentUnavailableView {
            Label("Nothing mapped yet", systemImage: "lightbulb")
        } description: {
            Text("Switch one switch off and note what goes dark. Then you can find it here.")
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
                if shortName == nil {
                    Spacer(minLength: 8)
                    Text(sw.code)
                        .font(.fio(.body, .semibold, mono: true))
                }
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
