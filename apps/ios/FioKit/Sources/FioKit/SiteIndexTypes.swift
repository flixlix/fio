import Foundation

public enum Feed: Hashable, Sendable {
    case module(String)
    case port(cabinetID: String, n: Int)
}

enum EntryKind: String, Hashable, Sendable, CaseIterable {
    case light
    case socket
    case appliance
    case data

    init(_ kind: PointKind) {
        switch kind {
        case .light: self = .light
        case .socket: self = .socket
        case .appliance: self = .appliance
        }
    }

    var searchWords: String {
        switch self {
        case .light: "light lights lamp lamps ceiling"
        case .socket: "socket sockets outlet outlets plug plugs power"
        case .appliance: "appliance appliances device machine"
        case .data: "network lan ethernet data port jack patch internet wifi"
        }
    }
}

public struct Entry: Hashable, Sendable {
    public var roomId: String?
    public var room: String
    public var name: String
    public var feed: Feed
    public var pointID: String?
    let haystack: String
    let words: Set<String>
}

public struct PlacedModule: Hashable, Sendable, Identifiable {
    public var module: Module
    public var slot: Int
    public var id: String { module.id }
}

public struct PanelRow: Hashable, Sendable, Identifiable {
    public var number: Int
    public var modules: [PlacedModule]
    public var usedUnits: Int
    public var overflow: Bool
    public var id: Int { number }
}

public struct PanelLayout: Hashable, Sendable, Identifiable {
    public var panel: Panel
    public var rows: [PanelRow]
    public var columns: Int
    public var id: String { panel.id }

    public init(_ panel: Panel) {
        self.panel = panel
        rows = (1...max(1, panel.rowCount)).map { number in
            var slot = 1
            var placed: [PlacedModule] = []
            for module in panel.modules where module.row == number {
                placed.append(PlacedModule(module: module, slot: slot))
                slot += max(1, module.units)
            }
            return PanelRow(
                number: number, modules: placed, usedUnits: slot - 1, overflow: slot - 1 > panel.unitsPerRow)
        }
        columns = max(panel.unitsPerRow, rows.map(\.usedUnits).max() ?? 0, 1)
    }
}

public struct CabinetPort: Hashable, Sendable, Identifiable {
    public var cabinetID: String
    public var port: Port
    public var id: String { "\(cabinetID)#\(port.n)" }
}

public struct RoomRef: Hashable, Sendable {
    public var room: Room
    public var floor: Floor
}

public struct RoomContents: Hashable, Sendable {
    public struct Circuit: Hashable, Sendable, Identifiable {
        public var module: Module
        public var points: [Point]
        public var id: String { module.id }
    }

    public var room: Room
    public var floor: Floor?
    public var circuits: [Circuit]
    public var ports: [CabinetPort]

    public var isEmpty: Bool { circuits.isEmpty && ports.isEmpty }
}
