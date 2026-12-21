import FioKit
import SwiftUI

extension Need {
    static let order: [Need] = [.off, .job, .code]

    var title: String {
        switch self {
        case .off: "Something went off"
        case .job: "I need to switch something off"
        case .code: "What does a switch do?"
        }
    }

    var hint: String {
        switch self {
        case .off: "Find the switch that cut it"
        case .job: "For a repair or before drilling"
        case .code: "Tap it on the panel"
        }
    }

    var question: String {
        switch self {
        case .off: "What went off?"
        case .job: "What are you working on?"
        case .code: "Which switch?"
        }
    }

    var symbol: String {
        switch self {
        case .off: "bolt.slash"
        case .job: "wrench.and.screwdriver"
        case .code: "hand.tap"
        }
    }

    var thingsLead: String {
        switch self {
        case .off: "Tap what went off."
        case .job: "Tap what you’re working on."
        case .code: "Tap a thing to see its switch."
        }
    }

    func heading(for module: Module) -> String {
        switch self {
        case .off: module.type == .main ? "Switch \(module.code) back on" : "Flip \(module.code) back up"
        case .job: "Switch off \(module.code)"
        case .code: module.code
        }
    }
}

struct NeedCard: View {
    let need: Need

    var body: some View {
        HStack(spacing: 14) {
            Image(systemName: need.symbol)
                .font(.system(size: 20, weight: .medium))
                .foregroundStyle(Color.fioAccent)
                .frame(width: 44, height: 44)
                .background(Color.fioAccent.opacity(0.12), in: RoundedRectangle(cornerRadius: 12, style: .continuous))
            VStack(alignment: .leading, spacing: 2) {
                Text(need.title).font(.fio(.body, .semibold))
                Text(need.hint).font(.fio(.subheadline)).foregroundStyle(.secondary)
            }
        }
        .padding(.vertical, 6)
        .accessibilityElement(children: .combine)
    }
}

struct NeedView: View {
    let need: Need

    var body: some View {
        if need == .code {
            TapSwitchView()
        } else {
            PickRoomView(need: need)
        }
    }
}

private struct PickRoomView: View {
    let need: Need
    @State private var query = ""

    var body: some View {
        SiteContent { index in
            List {
                if query.trimmingCharacters(in: .whitespaces).isEmpty {
                    rooms(index)
                } else {
                    SearchAnswers(need: need, query: query, index: index)
                }
            }
            .listStyle(.insetGrouped)
        }
        .navigationTitle(need.question)
        .navigationBarTitleDisplayMode(.inline)
        .searchable(
            text: $query, placement: .navigationBarDrawer(displayMode: .always),
            prompt: need == .off ? "Kitchen, oven, hall light…" : "Bathroom mirror light…"
        )
        .autocorrectionDisabled()
        .textInputAutocapitalization(.never)
    }

    @ViewBuilder
    private func rooms(_ index: SiteIndex) -> some View {
        let floors = index.site.floors.filter { floor in
            floor.rooms.contains { index.contents(ofRoom: $0.id)?.circuits.isEmpty == false }
        }
        ForEach(floors) { floor in
            let rooms = floor.rooms.compactMap { index.contents(ofRoom: $0.id) }.filter { !$0.circuits.isEmpty }
            Section {
                ForEach(rooms, id: \.room.id) { contents in
                    NavigationLink(value: Route.things(need, roomID: contents.room.id)) {
                        VStack(alignment: .leading, spacing: 2) {
                            Text(contents.room.name).font(.fio(.body, .medium))
                            Text(
                                Lookup.join(contents.circuits.flatMap(\.points).prefix(3).map(\.name))
                                    + (contents.circuits.flatMap(\.points).count > 3 ? "…" : "")
                            )
                            .font(.fio(.footnote))
                            .foregroundStyle(.secondary)
                            .lineLimit(1)
                        }
                    }
                }
            } header: {
                VStack(alignment: .leading, spacing: 10) {
                    if floor.id == floors.first?.id {
                        Text(need == .off ? "Which room went dark? Tap it." : "Which room is it in? Tap it.")
                            .font(.fio(.callout))
                            .foregroundStyle(Color(.secondaryLabel))
                            .textCase(nil)
                            .accessibilityRemoveTraits(.isHeader)
                    }
                    Text(index.site.floors.count > 1 ? floor.name : "Rooms")
                }
            }
        }
        let loose = index.breakers.flatMap { module in
            module.points.filter { index.room(id: $0.roomId) == nil }.map { (module, $0) }
        }
        if !loose.isEmpty {
            Section("Not in a room") {
                ForEach(loose, id: \.1.id) { module, point in
                    NavigationLink(value: Route.answer(need, moduleID: module.id, pointIDs: [point.id])) {
                        PointLabel(room: nil, name: point.name, symbol: point.kind.symbol)
                    }
                }
            }
        }
    }
}
