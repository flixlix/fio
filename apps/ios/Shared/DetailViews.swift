import FioKit
import SwiftUI

struct RouteDestination: View {
    let route: Route

    var body: some View {
        switch route {
        case .module(let id): ModuleDetailView(moduleID: id)
        case .port(let cabinetID, let n): PortDetailView(cabinetID: cabinetID, n: n)
        case .room(let id): RoomDetailView(roomID: id)
        }
    }
}

struct ShareSiteLinkButton: View {
    @Environment(AppModel.self) private var model
    var route: Route?

    var body: some View {
        if let link = model.link(for: route) {
            ShareLink(item: link.universalURL) {
                Label("Share link", systemImage: "square.and.arrow.up")
            }
        }
    }
}

struct ModuleDetailView: View {
    let moduleID: String

    var body: some View {
        SiteContent { index in
            if let module = index.module(id: moduleID) {
                content(module, index)
            } else {
                ContentUnavailableView("Not on this panel", systemImage: "questionmark.square.dashed")
            }
        }
        .toolbar { ShareSiteLinkButton(route: .module(moduleID)) }
    }

    @ViewBuilder
    private func content(_ module: Module, _ index: SiteIndex) -> some View {
        let rcd = index.rcd(protecting: module)
        List {
            Section {
                DetailHeader(badge: CodeBadge(module: module, size: .large), title: index.title(of: module), subtitle: index.meta(of: module))
                Callout(text: callout(module, rcd: rcd, index: index))
                if let layout = index.layout(of: module) {
                    PanelDiagram(layout: layout, highlighted: Set([module.id] + (rcd.map { [$0.id] } ?? [])), compact: true, interactive: false)
                        .accessibilityHidden(true)
                }
            }
            .listRowSeparator(.hidden)

            switch module.type {
            case .breaker:
                feeds(module, index)
                if let rcd {
                    Section("Upstream RCD") {
                        NavigationLink(value: Route.module(rcd.id)) { ModuleRow(module: rcd, index: index) }
                    }
                }
                Section { SafetyNote() }
            case .rcd:
                Section("Protects") {
                    let protected = index.breakers(protectedBy: module)
                    if protected.isEmpty {
                        Text("No breakers assigned yet.").foregroundStyle(.secondary)
                    }
                    ForEach(protected) { breaker in
                        NavigationLink(value: Route.module(breaker.id)) { ModuleRow(module: breaker, index: index) }
                    }
                }
            case .main, .other:
                EmptyView()
            }
        }
        .listStyle(.insetGrouped)
        .navigationTitle(module.code)
        .navigationBarTitleDisplayMode(.inline)
    }

    @ViewBuilder
    private func feeds(_ module: Module, _ index: SiteIndex) -> some View {
        let roomIDs = module.points.map(\.roomId).reduce(into: [String?]()) { if !$0.contains($1) { $0.append($1) } }
        if module.points.isEmpty {
            Section("Feeds") { Text("Nothing recorded yet.").foregroundStyle(.secondary) }
        }
        ForEach(roomIDs, id: \.self) { roomID in
            Section(index.roomName(roomID) ?? "No room") {
                ForEach(module.points.filter { $0.roomId == roomID }) { point in
                    if let roomID, index.room(id: roomID) != nil {
                        NavigationLink(value: Route.room(roomID)) {
                            PointLabel(room: nil, name: point.name, symbol: point.kind.symbol)
                        }
                    } else {
                        PointLabel(room: nil, name: point.name, symbol: point.kind.symbol)
                    }
                }
            }
        }
    }

    private func callout(_ module: Module, rcd: Module?, index: SiteIndex) -> String {
        switch module.type {
        case .breaker:
            var text = "Switch off \(module.code) to work on anything it feeds (\(plural(module.points.count, "point")))."
            if let rcd { text += " If you can't find it, \(rcd.code) cuts \(index.range(of: rcd)) together." }
            return text
        case .rcd:
            let count = index.breakers(protectedBy: module).count
            return "Residual current device. Tripping it cuts \(plural(count, "circuit")) at once. If it trips again right after you reset it, unplug things on those circuits one by one to find the fault."
        case .main:
            return "Cuts power to everything on this panel, including the network cabinet if it's fed from here."
        case .other:
            return "\(module.label.isEmpty ? module.code : module.label). Doesn't feed any rooms directly."
        }
    }
}

struct PortDetailView: View {
    let cabinetID: String
    let n: Int

    var body: some View {
        SiteContent { index in
            let port = index.port(cabinetID: cabinetID, n: n)
            List {
                Section {
                    DetailHeader(
                        badge: CodeBadge(port: n, size: .large),
                        title: index.title(ofPort: n, cabinetID: cabinetID),
                        subtitle: "\(index.portLabel(n, cabinetID: cabinetID)) → switch port \(n)"
                    )
                    Callout(text: callout(port), tone: .network)
                    if let cabinet = index.cabinet(id: cabinetID) {
                        PatchPanelGrid(cabinet: cabinet, highlighted: n, compact: true, interactive: false)
                            .accessibilityHidden(true)
                    }
                }
                .listRowSeparator(.hidden)

                if let port {
                    Section("Details") {
                        LabeledContent("Leads to", value: index.title(ofPort: n, cabinetID: cabinetID))
                        LabeledContent("Device", value: port.deviceText)
                        LabeledContent("Switch", value: port.poe ? "Port \(n) · PoE" : "Port \(n)")
                    }
                    if let ref = index.room(id: port.roomId) {
                        Section {
                            NavigationLink(value: Route.room(ref.room.id)) {
                                Label("Everything in \(ref.room.name)", systemImage: "square.split.2x2")
                            }
                        }
                    }
                }
            }
            .listStyle(.insetGrouped)
            .navigationTitle("P\(n)")
            .navigationBarTitleDisplayMode(.inline)
        }
        .toolbar { ShareSiteLinkButton(route: .port(cabinetID: cabinetID, n: n)) }
    }

    private func callout(_ port: Port?) -> String {
        guard let port else { return "Spare. Nothing is recorded for this port." }
        if port.poe { return "Powered over the cable (PoE). Unplugging port \(port.n) switches the \(port.deviceText.lowercased()) off." }
        if !port.device.isEmpty { return "Data only. No breaker involved." }
        return "Wired, but nothing is plugged in at the wall."
    }
}

struct RoomDetailView: View {
    let roomID: String

    var body: some View {
        SiteContent { index in
            if let contents = index.contents(ofRoom: roomID) {
                List {
                    if contents.isEmpty {
                        ContentUnavailableView("Nothing recorded in \(contents.room.name)", systemImage: "square.dashed")
                            .listRowBackground(Color.clear)
                    }
                    ForEach(contents.circuits) { circuit in
                        Section {
                            NavigationLink(value: Route.module(circuit.module.id)) {
                                HStack(spacing: 12) {
                                    CodeBadge(module: circuit.module, size: .small)
                                    Text(index.title(of: circuit.module)).font(.fio(.subheadline)).foregroundStyle(.secondary)
                                }
                            }
                            ForEach(circuit.points) { point in
                                PointLabel(room: nil, name: point.name, symbol: point.kind.symbol)
                            }
                        }
                    }
                    if !contents.ports.isEmpty {
                        Section("Network") {
                            ForEach(contents.ports) { item in
                                NavigationLink(value: Route.port(cabinetID: item.cabinetID, n: item.port.n)) {
                                    PortRow(item: item, index: index)
                                }
                            }
                        }
                    }
                }
                .listStyle(.insetGrouped)
                .navigationTitle(contents.room.name)
                .toolbarTitleDisplayMode(.inline)
            } else {
                ContentUnavailableView("This room no longer exists", systemImage: "square.dashed")
            }
        }
    }
}
