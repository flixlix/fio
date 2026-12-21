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
                    NavigationLink(value: route(for: result)) {
                        MatchRow(result: result, index: index)
                    }
                }
            }
        }
    }

    private func route(for result: SearchResult) -> Route {
        switch result.feed {
        case .sw(let id): .answer(switchID: id, thingIDs: result.matches.compactMap(\.thingID))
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
                row(CodeBadge(sw: sw, size: .small), title: title(sw), detail: detail(sw))
            }
        case .port(let cabinetID, let n):
            row(
                CodeBadge(port: n, size: .small), title: index.title(ofPort: n, cabinetID: cabinetID),
                detail: index.portLabel(n, cabinetID: cabinetID))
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

    private func row(_ badge: CodeBadge, title: String, detail: String) -> some View {
        HStack(spacing: 12) {
            badge
            VStack(alignment: .leading, spacing: 2) {
                Text(title).lineLimit(2)
                Text(detail).font(.fio(.footnote)).foregroundStyle(.secondary)
            }
        }
    }
}
