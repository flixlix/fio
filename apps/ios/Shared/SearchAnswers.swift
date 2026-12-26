import FioKit
import SwiftUI

struct SearchAnswers: View {
    let query: String
    let index: SiteIndex

    var body: some View {
        let results = index.search(query)
        if results.isEmpty {
            ContentUnavailableView.search(text: query)
                .listRowBackground(Color.clear)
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

private struct MatchRow: View {
    let result: SearchResult
    let index: SiteIndex

    var body: some View {
        if let sw = index.sw(id: result.switchID) {
            HStack(spacing: 12) {
                CodeBadge(code: sw.code)
                VStack(alignment: .leading, spacing: 2) {
                    Text(title(sw)).lineLimit(2)
                    Text(detail(sw)).font(.fio(.footnote)).foregroundStyle(.secondary)
                }
            }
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
