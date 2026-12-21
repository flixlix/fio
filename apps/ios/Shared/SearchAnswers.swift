import FioKit
import SwiftUI

struct SearchAnswers: View {
    let need: Need
    let query: String
    let index: SiteIndex

    var body: some View {
        let results = index.search(query)
        if results.isEmpty {
            ContentUnavailableView.search(text: query)
                .listRowBackground(Color.clear)
        } else {
            let top = results.first.flatMap { result -> (SearchResult, Switch)? in
                guard case .sw(let id) = result.feed, let sw = index.sw(id: id) else { return nil }
                return (result, sw)
            }
            if let top {
                let sw = top.1
                let thingIDs = top.0.matches.compactMap(\.thingID)
                Section {
                    AnswerCard(need: need, sw: sw, thingIDs: thingIDs, index: index)
                    NavigationLink(value: Route.answer(need, switchID: sw.id, thingIDs: thingIDs)) {
                        Text("Everything on \(sw.code)").font(.fio(.body, .medium))
                    }
                } header: {
                    Text(results.count > 1 ? "Best match" : "Answer")
                }
            }
            let rest = top == nil ? results : Array(results.dropFirst())
            if !rest.isEmpty {
                Section(top == nil ? "Matches" : "Also matches") {
                    ForEach(rest) { result in
                        NavigationLink(value: route(for: result)) {
                            MatchRow(result: result, index: index)
                        }
                    }
                }
            }
            Section { SafetyNote() }
        }
    }

    private func route(for result: SearchResult) -> Route {
        switch result.feed {
        case .sw(let id): .answer(need, switchID: id, thingIDs: result.matches.compactMap(\.thingID))
        case .port(let cabinetID, let n): .port(cabinetID: cabinetID, n: n)
        }
    }
}

private struct MatchRow: View {
    let result: SearchResult
    let index: SiteIndex

    var body: some View {
        switch result.feed {
        case .sw(let id):
            if let sw = index.sw(id: id) {
                HStack(spacing: 12) {
                    CodeBadge(sw: sw, size: .small)
                    VStack(alignment: .leading, spacing: 2) {
                        Text(
                            result.matches.isEmpty
                                ? index.title(of: sw)
                                : Lookup.join(
                                    result.matches.map {
                                        [$0.room, $0.name].filter { !$0.isEmpty }.joined(separator: " · ")
                                    })
                        )
                        .lineLimit(2)
                        Text(index.location(of: sw)).font(.fio(.footnote)).foregroundStyle(.secondary)
                    }
                }
            }
        case .port(let cabinetID, let n):
            HStack(spacing: 12) {
                CodeBadge(port: n, size: .small)
                VStack(alignment: .leading, spacing: 2) {
                    Text(index.title(ofPort: n, cabinetID: cabinetID))
                    Text(index.portLabel(n, cabinetID: cabinetID)).font(.fio(.footnote)).foregroundStyle(.secondary)
                }
            }
        }
    }
}

struct ThingsView: View {
    let need: Need
    let roomID: String

    var body: some View {
        SiteContent { index in
            if let contents = index.contents(ofRoom: roomID) {
                let things = contents.breakers.flatMap { breaker in breaker.things.map { (breaker.sw, $0) } }
                List {
                    Section {
                        ForEach(things, id: \.1.id) { sw, thing in
                            NavigationLink(value: Route.answer(need, switchID: sw.id, thingIDs: [thing.id])) {
                                HStack {
                                    ThingLabel(room: nil, name: thing.name, symbol: thing.kind.symbol)
                                    Spacer(minLength: 8)
                                    Text(sw.code)
                                        .font(.fio(.subheadline, .medium, mono: true))
                                        .foregroundStyle(.secondary)
                                }
                            }
                        }
                    } header: {
                        Text(need.thingsLead)
                            .font(.fio(.callout))
                            .foregroundStyle(Color(.secondaryLabel))
                            .textCase(nil)
                            .accessibilityRemoveTraits(.isHeader)
                    }
                    if contents.breakers.count > 1 {
                        Section {
                            NavigationLink(value: Route.wholeRoom(need, roomID: roomID)) {
                                Label(
                                    need == .off
                                        ? "Everything in \(contents.room.name) went off"
                                        : "The whole room, like drilling a wall", systemImage: "square.dashed")
                            }
                        }
                    }
                }
                .listStyle(.insetGrouped)
                .navigationTitle(contents.room.name)
                .navigationBarTitleDisplayMode(.inline)
            } else {
                ContentUnavailableView("This room no longer exists", systemImage: "square.dashed")
            }
        }
    }
}

struct WholeRoomView: View {
    let need: Need
    let roomID: String

    var body: some View {
        SiteContent { index in
            if let contents = index.contents(ofRoom: roomID) {
                let thingIDs = contents.breakers.flatMap(\.things).map(\.id)
                switch index.likelyCause(of: contents.breakers.map(\.sw)) {
                case .one(let sw):
                    AnswerView(need: need, switchID: sw.id, thingIDs: thingIDs)
                case .shared(let rcd, _) where need == .off:
                    AnswerView(need: need, switchID: rcd.id, thingIDs: thingIDs)
                case .shared(_, let breakers), .several(let breakers):
                    SeveralSwitchesView(need: need, room: contents.room, breakers: breakers, index: index)
                case nil:
                    ContentUnavailableView("Nothing recorded in \(contents.room.name)", systemImage: "square.dashed")
                }
            }
        }
    }
}
