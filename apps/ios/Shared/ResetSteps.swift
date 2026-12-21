import FioKit
import SwiftUI

struct ResetSteps: View {
    let rcd: Module
    @State private var isOpen: Bool

    init(rcd: Module, expanded: Bool) {
        self.rcd = rcd
        _isOpen = State(initialValue: expanded)
    }

    var body: some View {
        DisclosureGroup(isExpanded: $isOpen) {
            VStack(alignment: .leading, spacing: 8) {
                ForEach(Array(steps.enumerated()), id: \.offset) { offset, step in
                    HStack(alignment: .firstTextBaseline, spacing: 10) {
                        Text("\(offset + 1).").font(.fio(.callout, .semibold)).monospacedDigit()
                        Text(step).font(.fio(.callout))
                    }
                }
            }
            .padding(.top, 8)
            .frame(maxWidth: .infinity, alignment: .leading)
        } label: {
            Text("How to reset \(rcd.code)").font(.fio(.body, .medium)).foregroundStyle(Color.fioAccent)
        }
    }

    private var steps: [String] {
        [
            "Switch off or unplug what you used last.",
            "Push \(rcd.code) all the way up.",
            "If it drops again straight away, leave it down and call an electrician.",
        ]
    }
}

struct FeedsList: View {
    let module: Module
    let index: SiteIndex

    var body: some View {
        switch module.type {
        case .breaker:
            let roomIDs = module.points.map(\.roomId).reduce(into: [String?]()) {
                if !$0.contains($1) { $0.append($1) }
            }
            if !module.points.isEmpty {
                GroupBox {
                    VStack(alignment: .leading, spacing: 14) {
                        ForEach(roomIDs, id: \.self) { roomID in
                            VStack(alignment: .leading, spacing: 8) {
                                roomTitle(roomID)
                                ForEach(module.points.filter { $0.roomId == roomID }) { point in
                                    PointLabel(room: nil, name: point.name, symbol: point.kind.symbol)
                                }
                            }
                        }
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                } label: {
                    Text("Everything on \(module.code)").font(.fio(.headline, .semibold))
                }
            }
            if let rcd = index.rcd(protecting: module) {
                NavigationLink(value: Route.module(rcd.id)) {
                    HStack(spacing: 12) {
                        CodeBadge(module: rcd, size: .small)
                        Text("Behind \(rcd.code), which cuts \(index.range(of: rcd))").foregroundStyle(.primary)
                        Spacer(minLength: 0)
                        Image(systemName: "chevron.right").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary)
                    }
                    .padding(14)
                    .background(
                        Color(.secondarySystemGroupedBackground),
                        in: RoundedRectangle(cornerRadius: 14, style: .continuous))
                }
                .buttonStyle(.plain)
            }
        case .rcd:
            let protected = index.breakers(protectedBy: module)
            if !protected.isEmpty {
                GroupBox {
                    VStack(alignment: .leading, spacing: 10) {
                        ForEach(protected) { breaker in
                            NavigationLink(value: Route.module(breaker.id)) {
                                HStack(spacing: 12) {
                                    CodeBadge(module: breaker, size: .small)
                                    Text(Lookup.feeds(breaker)).foregroundStyle(.primary).lineLimit(1)
                                    Spacer(minLength: 0)
                                    Image(systemName: "chevron.right").font(.footnote.weight(.semibold))
                                        .foregroundStyle(.tertiary)
                                }
                            }
                            .buttonStyle(.plain)
                        }
                    }
                } label: {
                    Text("\(module.code) cuts").font(.fio(.headline, .semibold))
                }
            }
        case .main, .other:
            EmptyView()
        }
    }

    @ViewBuilder
    private func roomTitle(_ roomID: String?) -> some View {
        let name = index.roomName(roomID) ?? "No room"
        if let roomID, index.room(id: roomID) != nil {
            NavigationLink(value: Route.room(roomID)) {
                HStack(spacing: 4) {
                    Text(name).font(.fio(.subheadline, .semibold))
                    Image(systemName: "chevron.right").font(.caption.weight(.semibold))
                }
                .foregroundStyle(.secondary)
            }
            .buttonStyle(.plain)
        } else {
            Text(name).font(.fio(.subheadline, .semibold)).foregroundStyle(.secondary)
        }
    }
}

struct TapSwitchView: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        SiteContent { index in
            ScrollView {
                VStack(alignment: .leading, spacing: 16) {
                    Text("Find the switch on your panel, then tap it here.")
                        .font(.fio(.callout))
                        .foregroundStyle(.secondary)
                    RowBrowser(site: index.site) { module in
                        model.findPath.append(.module(module.id))
                    }
                }
                .padding(20)
            }
            .background(Color(.systemGroupedBackground))
        }
        .navigationTitle(Need.code.question)
        .navigationBarTitleDisplayMode(.inline)
    }
}
