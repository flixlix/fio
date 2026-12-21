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
            let top = results.first.flatMap { result -> (SearchResult, Module)? in
                guard case .module(let id) = result.feed, let module = index.module(id: id) else { return nil }
                return (result, module)
            }
            if let top {
                let module = top.1
                let pointIDs = top.0.matches.compactMap(\.pointID)
                Section {
                    AnswerCard(need: need, module: module, pointIDs: pointIDs, index: index)
                    NavigationLink(value: Route.answer(need, moduleID: module.id, pointIDs: pointIDs)) {
                        Text("Everything on \(module.code)").font(.fio(.body, .medium))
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
        case .module(let id): .answer(need, moduleID: id, pointIDs: result.matches.compactMap(\.pointID))
        case .port(let cabinetID, let n): .port(cabinetID: cabinetID, n: n)
        }
    }
}

private struct MatchRow: View {
    let result: SearchResult
    let index: SiteIndex

    var body: some View {
        switch result.feed {
        case .module(let id):
            if let module = index.module(id: id) {
                HStack(spacing: 12) {
                    CodeBadge(module: module, size: .small)
                    VStack(alignment: .leading, spacing: 2) {
                        Text(
                            result.matches.isEmpty
                                ? index.title(of: module)
                                : Lookup.join(
                                    result.matches.map {
                                        [$0.room, $0.name].filter { !$0.isEmpty }.joined(separator: " · ")
                                    })
                        )
                        .lineLimit(2)
                        Text(index.location(of: module)).font(.fio(.footnote)).foregroundStyle(.secondary)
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
                let things = contents.circuits.flatMap { circuit in circuit.points.map { (circuit.module, $0) } }
                List {
                    Section {
                        ForEach(things, id: \.1.id) { module, point in
                            NavigationLink(value: Route.answer(need, moduleID: module.id, pointIDs: [point.id])) {
                                HStack {
                                    PointLabel(room: nil, name: point.name, symbol: point.kind.symbol)
                                    Spacer(minLength: 8)
                                    Text(module.code)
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
                    if contents.circuits.count > 1 {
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
                let pointIDs = contents.circuits.flatMap(\.points).map(\.id)
                switch index.likelyCause(of: contents.circuits.map(\.module)) {
                case .one(let module):
                    AnswerView(need: need, moduleID: module.id, pointIDs: pointIDs)
                case .shared(let rcd, _) where need == .off:
                    AnswerView(need: need, moduleID: rcd.id, pointIDs: pointIDs)
                case .shared(_, let breakers), .several(let breakers):
                    SeveralSwitchesView(need: need, room: contents.room, breakers: breakers, index: index)
                case nil:
                    ContentUnavailableView("Nothing recorded in \(contents.room.name)", systemImage: "square.dashed")
                }
            }
        }
    }
}
