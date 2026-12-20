import FioKit
import SwiftUI

struct FindView: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        @Bindable var model = model
        SiteContent { index in
            List {
                if model.query.trimmingCharacters(in: .whitespaces).isEmpty {
                    idle(index)
                } else {
                    results(index)
                }
            }
            .listStyle(.insetGrouped)
        }
        .navigationTitle("Find")
        .searchable(text: $model.query, placement: .navigationBarDrawer(displayMode: .always), prompt: "Light, socket, room or breaker")
        .autocorrectionDisabled()
        .textInputAutocapitalization(.never)
    }

    @ViewBuilder
    private func idle(_ index: SiteIndex) -> some View {
        Section {
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 8) {
                    ForEach(index.roomsInUse) { room in
                        Button(room.name) { model.query = room.name }
                            .buttonStyle(.bordered)
                            .buttonBorderShape(.capsule)
                    }
                }
                .padding(.vertical, 4)
            }
            .listRowInsets(EdgeInsets(top: 4, leading: 16, bottom: 4, trailing: 16))
        } header: {
            Text("What are you working on?")
        }

        Section("All circuits") {
            ForEach(index.breakers) { module in
                NavigationLink(value: Route.module(module.id)) {
                    ModuleRow(module: module, index: index)
                }
            }
        }
    }

    @ViewBuilder
    private func results(_ index: SiteIndex) -> some View {
        let results = index.search(model.query)
        if results.isEmpty {
            ContentUnavailableView.search(text: model.query)
                .listRowBackground(Color.clear)
        } else {
            ForEach(results) { result in
                Section {
                    NavigationLink(value: route(for: result.feed)) {
                        ResultCard(result: result, index: index)
                    }
                }
            }
            Section {
                SafetyNote()
            }
        }
    }

    private func route(for feed: Feed) -> Route {
        switch feed {
        case .module(let id): .module(id)
        case .port(let cabinetID, let n): .port(cabinetID: cabinetID, n: n)
        }
    }
}

struct ResultCard: View {
    let result: SearchResult
    let index: SiteIndex

    var body: some View {
        switch result.feed {
        case .module(let id):
            if let module = index.module(id: id) { moduleCard(module) }
        case .port(let cabinetID, let n):
            portCard(n, cabinetID: cabinetID)
        }
    }

    @ViewBuilder
    private func moduleCard(_ module: Module) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 14) {
                CodeBadge(module: module, size: .large)
                VStack(alignment: .leading, spacing: 2) {
                    Text(module.type == .breaker ? "Switch off \(module.code)" : "Open \(module.code)")
                        .font(.fio(.title3, .semibold))
                    Text([module.label, index.meta(of: module)].filter { !$0.isEmpty }.joined(separator: " · "))
                        .font(.fio(.subheadline))
                        .foregroundStyle(.secondary)
                }
            }
            if module.type == .breaker {
                let matched = result.matches
                let others = module.points.filter { point in
                    !matched.contains { $0.pointID == point.id }
                }
                VStack(alignment: .leading, spacing: 6) {
                    ForEach(Array(matched.enumerated()), id: \.offset) { _, entry in
                        PointLabel(room: entry.room, name: entry.name, symbol: entry.kind.symbol, emphasized: true)
                    }
                    ForEach(Array(others.prefix(4).enumerated()), id: \.offset) { _, point in
                        let room = index.roomName(point.roomId) ?? ""
                        PointLabel(room: matched.isEmpty ? room : "Also off: \(room)", name: point.name, symbol: point.kind.symbol)
                            .font(.fio(.subheadline))
                            .foregroundStyle(.secondary)
                    }
                    if others.count > 4 {
                        Text("+\(others.count - 4) more").font(.fio(.subheadline)).foregroundStyle(.secondary)
                    }
                }
                if let rcd = index.rcd(protecting: module) {
                    Text("Can't find it? \(rcd.code) cuts \(index.range(of: rcd)) together.")
                        .font(.fio(.footnote))
                        .foregroundStyle(.secondary)
                }
            }
        }
        .padding(.vertical, 6)
    }

    @ViewBuilder
    private func portCard(_ n: Int, cabinetID: String) -> some View {
        let port = index.port(cabinetID: cabinetID, n: n)
        VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 14) {
                CodeBadge(port: n, size: .large)
                VStack(alignment: .leading, spacing: 2) {
                    Text(index.portLabel(n, cabinetID: cabinetID)).font(.fio(.title3, .semibold))
                    Text(["Switch port \(n)", port?.deviceText, port?.poe == true ? "PoE" : nil].compactMap { $0 }.joined(separator: " · "))
                        .font(.fio(.subheadline))
                        .foregroundStyle(.secondary)
                }
            }
            ForEach(Array(result.matches.enumerated()), id: \.offset) { _, entry in
                PointLabel(room: entry.room, name: entry.name, symbol: entry.kind.symbol, emphasized: true)
            }
        }
        .padding(.vertical, 6)
    }
}

struct SiteContent<Content: View>: View {
    @Environment(AppModel.self) private var model
    @ViewBuilder var content: (SiteIndex) -> Content

    var body: some View {
        if let index = model.index {
            content(index)
        } else if let error = model.loadError {
            ContentUnavailableView("Couldn't load this site", systemImage: "exclamationmark.triangle", description: Text(error))
        } else {
            ProgressView()
        }
    }
}
