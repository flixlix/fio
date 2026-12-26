import Foundation

extension SeedData {
    static var homeSwitches: [Switch] {
        var sequence = 0
        func things(_ list: [(String, String, ThingKind)]) -> [Thing] {
            list.map { room, name, kind in
                sequence += 1
                return Thing(
                    id: "thing_seed" + String(format: "%03d", sequence), roomId: "room_\(room)", name: name, kind: kind)
            }
        }
        func sw(
            _ code: String,
            _ row: Int,
            _ type: SwitchType,
            _ rating: String,
            _ label: String,
            _ rcd: String?,
            _ list: [(String, String, ThingKind)] = [],
            slots: Int? = nil
        ) -> Switch {
            Switch(
                id: "sw_\(code.lowercased())",
                code: code,
                type: type,
                rating: rating,
                label: label,
                row: row,
                slots: slots ?? (type == .rcd ? 2 : type == .main ? 3 : 1),
                feederId: rcd.map { "sw_\($0.lowercased())" },
                things: things(list)
            )
        }
        return [
            sw("Q1", 1, .main, "63 A", "Main switch", nil),
            sw("SPD", 1, .other, "Type 2", "Surge protection", nil, slots: 1),
            sw("FI1", 1, .rcd, "40 A 30 mA", "RCD ground floor", nil),
            sw(
                "F1", 1, .breaker, "B16", "Kitchen sockets", "FI1",
                [
                    ("kitchen", "Counter sockets left", .socket),
                    ("kitchen", "Counter sockets right", .socket),
                    ("kitchen", "Coffee machine", .appliance),
                ]),
            sw(
                "F2", 1, .breaker, "B16", "Dishwasher", "FI1",
                [
                    ("kitchen", "Dishwasher", .appliance)
                ]),
            sw(
                "F3", 1, .breaker, "3×B16", "Cooktop", "FI1",
                [
                    ("kitchen", "Induction cooktop", .appliance)
                ], slots: 3),
            sw(
                "F4", 1, .breaker, "B16", "Oven", "FI1",
                [
                    ("kitchen", "Oven", .appliance)
                ]),
            sw("FI2", 2, .rcd, "40 A 30 mA", "RCD first floor & basement", nil),
            sw(
                "F5", 2, .breaker, "B10", "Ground floor lights", "FI1",
                [
                    ("hall", "Ceiling light", .light),
                    ("kitchen", "Ceiling spots", .light),
                    ("living", "Ceiling light", .light),
                    ("dining", "Pendant over table", .light),
                    ("wc", "Mirror light", .light),
                ]),
            sw(
                "F6", 2, .breaker, "B16", "Living & dining sockets", "FI1",
                [
                    ("living", "TV wall sockets", .socket),
                    ("living", "Sofa sockets", .socket),
                    ("dining", "Sockets", .socket),
                    ("hall", "Sockets", .socket),
                ]),
            sw(
                "F7", 2, .breaker, "B16", "Terrace", "FI1",
                [
                    ("terrace", "Outdoor socket", .socket),
                    ("terrace", "Wall lights", .light),
                ]),
            sw(
                "F8", 2, .breaker, "B10", "First floor lights", "FI2",
                [
                    ("landing", "Ceiling light", .light),
                    ("bedroom", "Ceiling light", .light),
                    ("kids", "Ceiling light", .light),
                    ("office", "Ceiling light", .light),
                ]),
            sw(
                "F9", 2, .breaker, "B16", "Bedroom & kids' sockets", "FI2",
                [
                    ("bedroom", "Bedside sockets", .socket),
                    ("kids", "Sockets", .socket),
                ]),
            sw(
                "F10", 2, .breaker, "B16", "Bathroom", "FI2",
                [
                    ("bath", "Mirror light", .light),
                    ("bath", "Ceiling spots", .light),
                    ("bath", "Sockets by the sink", .socket),
                    ("bath", "Towel heater", .appliance),
                ]),
            sw(
                "F11", 2, .breaker, "B16", "Office", "FI2",
                [
                    ("office", "Desk sockets", .socket),
                    ("office", "Printer", .appliance),
                ]),
            sw(
                "F12", 3, .breaker, "B16", "Washing machine", "FI2",
                [
                    ("laundry", "Washing machine", .appliance)
                ]),
            sw(
                "F13", 3, .breaker, "B16", "Dryer", "FI2",
                [
                    ("laundry", "Dryer", .appliance)
                ]),
            sw(
                "F14", 3, .breaker, "B10", "Basement lights", "FI2",
                [
                    ("utility", "Ceiling light", .light),
                    ("laundry", "Ceiling light", .light),
                    ("workshop", "Strip lights", .light),
                ]),
            sw(
                "F15", 3, .breaker, "B16", "Workshop sockets", "FI2",
                [
                    ("workshop", "Workbench sockets", .socket),
                    ("workshop", "Freezer", .appliance),
                ]),
            sw(
                "F16", 3, .breaker, "B16", "Heating", nil,
                [
                    ("utility", "Heat pump controller", .appliance),
                    ("utility", "Circulation pump", .appliance),
                ]),
            sw(
                "F17", 3, .breaker, "B16", "Network cabinet", nil,
                [
                    ("utility", "Network cabinet sockets", .socket)
                ]),
            sw(
                "F18", 3, .breaker, "B6", "Doorbell & smoke detectors", nil,
                [
                    ("hall", "Doorbell transformer", .appliance),
                    ("landing", "Smoke detector base", .appliance),
                ]),
            sw("F19", 3, .breaker, "B16", "Spare", "FI2"),
        ]
    }
}
