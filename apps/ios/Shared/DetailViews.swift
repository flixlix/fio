import FioKit
import SwiftUI

struct RouteDestination: View {
    let route: Route

    var body: some View {
        switch route {
        case .module(let id): ModuleDetailView(moduleID: id)
        case .port(let n): PortDetailView(n: n)
        case .room(let room): RoomDetailView(room: room)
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
    @Environment(AppModel.self) private var model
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
                PanelDiagram(index: index, highlighted: Set([module.id] + (rcd.map { [$0.id] } ?? [])), compact: true, interactive: false)
                    .accessibilityHidden(true)
            }
            .listRowSeparator(.hidden)

            switch module.type {
            case .breaker:
                feeds(module)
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
    private func feeds(_ module: Module) -> some View {
        let rooms = module.points.map(\.room).reduce(into: [String]()) { if !$0.contains($1) { $0.append($1) } }
        if module.points.isEmpty {
            Section("Feeds") { Text("Nothing recorded yet.").foregroundStyle(.secondary) }
        }
        ForEach(rooms, id: \.self) { room in
            Section(room.isEmpty ? "No room" : room) {
                ForEach(Array(module.points.filter { $0.room == room }.enumerated()), id: \.offset) { _, point in
                    NavigationLink(value: Route.room(point.room)) {
                        PointLabel(room: nil, name: point.name, symbol: point.kind.symbol)
                    }
                    .disabled(point.room.isEmpty)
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
            return "Cuts power to the whole house, including the network cabinet."
        case .other:
            return "\(module.label.isEmpty ? module.code : module.label). Doesn't feed any rooms directly."
        }
    }
}

struct PortDetailView: View {
    let n: Int

    var body: some View {
        SiteContent { index in
            let port = index.port(n)
            List {
                Section {
                    DetailHeader(
                        badge: CodeBadge(port: n, size: .large),
                        title: index.title(ofPort: n),
                        subtitle: "Patch port \(n) → switch port \(n)"
                    )
                    Callout(text: callout(port), tone: .network)
                    PatchPanelGrid(index: index, highlighted: n, compact: true, interactive: false)
                        .accessibilityHidden(true)
                }
                .listRowSeparator(.hidden)

                if let port {
                    Section("Details") {
                        LabeledContent("Leads to", value: [port.room, port.jack].filter { !$0.isEmpty }.joined(separator: ", "))
                        LabeledContent("Device", value: port.deviceText)
                        LabeledContent("Switch", value: port.poe ? "Port \(n) · PoE" : "Port \(n)")
                    }
                    if !port.room.isEmpty {
                        Section {
                            NavigationLink(value: Route.room(port.room)) {
                                Label("Everything in \(port.room)", systemImage: "square.split.2x2")
                            }
                        }
                    }
                }
            }
            .listStyle(.insetGrouped)
            .navigationTitle("P\(n)")
            .navigationBarTitleDisplayMode(.inline)
        }
        .toolbar { ShareSiteLinkButton(route: .port(n)) }
    }

    private func callout(_ port: Port?) -> String {
        guard let port else { return "Spare. Nothing is recorded for this port." }
        if port.poe { return "Powered over the cable (PoE). Unplugging port \(port.n) switches the \(port.deviceText.lowercased()) off." }
        if !port.device.isEmpty { return "Data only. No breaker involved." }
        return "Wired, but nothing is plugged in at the wall."
    }
}

struct RoomDetailView: View {
    let room: String

    var body: some View {
        SiteContent { index in
            let contents = index.contents(of: room)
            List {
                if contents.isEmpty {
                    ContentUnavailableView("Nothing recorded in \(room)", systemImage: "square.dashed")
                        .listRowBackground(Color.clear)
                }
                ForEach(contents.circuits) { circuit in
                    Section {
                        NavigationLink(value: Route.module(circuit.module.id)) {
                            HStack(spacing: 12) {
                                CodeBadge(module: circuit.module, size: .small)
                                Text(index.title(of: circuit.module)).font(.subheadline).foregroundStyle(.secondary)
                            }
                        }
                        ForEach(Array(circuit.points.enumerated()), id: \.offset) { _, point in
                            PointLabel(room: nil, name: point.name, symbol: point.kind.symbol)
                        }
                    }
                }
                if !contents.ports.isEmpty {
                    Section("Network") {
                        ForEach(contents.ports) { port in
                            NavigationLink(value: Route.port(port.n)) { PortRow(port: port) }
                        }
                    }
                }
            }
            .listStyle(.insetGrouped)
            .navigationTitle(room)
            .toolbarTitleDisplayMode(.inline)
        }
    }
}
