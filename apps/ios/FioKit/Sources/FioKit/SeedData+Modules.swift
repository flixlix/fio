import Foundation

extension SeedData {
    static var homeModules: [Module] {
        var sequence = 0
        func points(_ list: [(String, String, PointKind)]) -> [Point] {
            list.map { room, name, kind in
                sequence += 1
                return Point(
                    id: "pt_seed" + String(format: "%03d", sequence), roomId: "room_\(room)", name: name, kind: kind)
            }
        }
        func module(
            _ code: String,
            _ row: Int,
            _ type: ModuleType,
            _ rating: String,
            _ label: String,
            _ rcd: String?,
            _ list: [(String, String, PointKind)] = [],
            units: Int? = nil
        ) -> Module {
            Module(
                id: "mod_\(code.lowercased())",
                code: code,
                type: type,
                rating: rating,
                label: label,
                row: row,
                units: units ?? (type == .rcd ? 2 : type == .main ? 3 : 1),
                rcdId: rcd.map { "mod_\($0.lowercased())" },
                points: points(list)
            )
        }
        return [
            module("Q1", 1, .main, "63 A", "Main switch", nil),
            module("SPD", 1, .other, "Type 2", "Surge protection", nil, units: 1),
            module("FI1", 1, .rcd, "40 A 30 mA", "RCD ground floor", nil),
            module(
                "F1", 1, .breaker, "B16", "Kitchen sockets", "FI1",
                [
                    ("kitchen", "Counter sockets left", .socket),
                    ("kitchen", "Counter sockets right", .socket),
                    ("kitchen", "Coffee machine", .appliance),
                ]),
            module(
                "F2", 1, .breaker, "B16", "Dishwasher", "FI1",
                [
                    ("kitchen", "Dishwasher", .appliance)
                ]),
            module(
                "F3", 1, .breaker, "3×B16", "Cooktop", "FI1",
                [
                    ("kitchen", "Induction cooktop", .appliance)
                ], units: 3),
            module(
                "F4", 1, .breaker, "B16", "Oven", "FI1",
                [
                    ("kitchen", "Oven", .appliance)
                ]),
            module("FI2", 2, .rcd, "40 A 30 mA", "RCD first floor & basement", nil),
            module(
                "F5", 2, .breaker, "B10", "Ground floor lights", "FI1",
                [
                    ("hall", "Ceiling light", .light),
                    ("kitchen", "Ceiling spots", .light),
                    ("living", "Ceiling light", .light),
                    ("dining", "Pendant over table", .light),
                    ("wc", "Mirror light", .light),
                ]),
            module(
                "F6", 2, .breaker, "B16", "Living & dining sockets", "FI1",
                [
                    ("living", "TV wall sockets", .socket),
                    ("living", "Sofa sockets", .socket),
                    ("dining", "Sockets", .socket),
                    ("hall", "Sockets", .socket),
                ]),
            module(
                "F7", 2, .breaker, "B16", "Terrace", "FI1",
                [
                    ("terrace", "Outdoor socket", .socket),
                    ("terrace", "Wall lights", .light),
                ]),
            module(
                "F8", 2, .breaker, "B10", "First floor lights", "FI2",
                [
                    ("landing", "Ceiling light", .light),
                    ("bedroom", "Ceiling light", .light),
                    ("kids", "Ceiling light", .light),
                    ("office", "Ceiling light", .light),
                ]),
            module(
                "F9", 2, .breaker, "B16", "Bedroom & kids' sockets", "FI2",
                [
                    ("bedroom", "Bedside sockets", .socket),
                    ("kids", "Sockets", .socket),
                ]),
            module(
                "F10", 2, .breaker, "B16", "Bathroom", "FI2",
                [
                    ("bath", "Mirror light", .light),
                    ("bath", "Ceiling spots", .light),
                    ("bath", "Sockets by the sink", .socket),
                    ("bath", "Towel heater", .appliance),
                ]),
            module(
                "F11", 2, .breaker, "B16", "Office", "FI2",
                [
                    ("office", "Desk sockets", .socket),
                    ("office", "Printer", .appliance),
                ]),
            module(
                "F12", 3, .breaker, "B16", "Washing machine", "FI2",
                [
                    ("laundry", "Washing machine", .appliance)
                ]),
            module(
                "F13", 3, .breaker, "B16", "Dryer", "FI2",
                [
                    ("laundry", "Dryer", .appliance)
                ]),
            module(
                "F14", 3, .breaker, "B10", "Basement lights", "FI2",
                [
                    ("utility", "Ceiling light", .light),
                    ("laundry", "Ceiling light", .light),
                    ("workshop", "Strip lights", .light),
                ]),
            module(
                "F15", 3, .breaker, "B16", "Workshop sockets", "FI2",
                [
                    ("workshop", "Workbench sockets", .socket),
                    ("workshop", "Freezer", .appliance),
                ]),
            module(
                "F16", 3, .breaker, "B16", "Heating", nil,
                [
                    ("utility", "Heat pump controller", .appliance),
                    ("utility", "Circulation pump", .appliance),
                ]),
            module(
                "F17", 3, .breaker, "B16", "Network cabinet", nil,
                [
                    ("utility", "Network cabinet sockets", .socket)
                ]),
            module(
                "F18", 3, .breaker, "B6", "Doorbell & smoke detectors", nil,
                [
                    ("hall", "Doorbell transformer", .appliance),
                    ("landing", "Smoke detector base", .appliance),
                ]),
            module("F19", 3, .breaker, "B16", "Spare", "FI2"),
        ]
    }
}
