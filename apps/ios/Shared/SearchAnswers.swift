import FioKit
import SwiftUI

struct SearchAnswers: View {
    let query: String
    let index: SiteIndex

    var body: some View {
        let results = index.search(query)
        if results.isEmpty {
            NotWrittenDown(siteID: index.site.id)
        } else {
            Section {
                ForEach(results) { result in
                    NavigationLink(
                        value: Route.answer(switchID: result.switchID, thingIDs: result.matches.map(\.thingID))
                    ) {
                        MatchRow(result: result, index: index)
                    }
                }
            }
        }
    }
}

private struct NotWrittenDown: View {
    @Environment(AppModel.self) private var model
    let siteID: SiteID

    var body: some View {
        ContentUnavailableView {
            Label("Not written down yet", systemImage: "magnifyingglass")
        } description: {
            if !model.usesSingleStack {
                Text("Switch things off one by one until it stops, and fio remembers it.")
            }
        } actions: {
            if !model.usesSingleStack {
                Button("Find its switch") { model.flow = .mapping(siteID) }
                    .buttonStyle(.borderedProminent)
            }
        }
        .listRowBackground(Color.clear)
    }
}

private struct MatchRow: View {
    let result: SearchResult
    let index: SiteIndex

    var body: some View {
        if let sw = index.sw(id: result.switchID) {
            CodeRow(title: title(sw), detail: detail(sw), code: sw.code)
        }
    }

    private func title(_ sw: Switch) -> String {
        guard !result.matches.isEmpty else { return index.title(of: sw) }
        return Lookup.join(result.matches.map(\.name))
    }

    private func detail(_ sw: Switch) -> String {
        let rooms = result.matches.map(\.room).filter { !$0.isEmpty }.reduce(into: [String]()) {
            if !$0.contains($1) { $0.append($1) }
        }
        return ([Lookup.join(rooms)] + [index.location(of: sw)]).filter { !$0.isEmpty }.joined(separator: " · ")
    }
}
