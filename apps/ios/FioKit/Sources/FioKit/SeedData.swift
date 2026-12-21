import Foundation

public enum SeedData {
    public static let homeID: SiteID = "site_seed"
    public static let gardenHouseID: SiteID = "site_garden"

    public static var sites: [Site] { [home, gardenHouse] }

    public static var home: Site {
        var sequence = 0
        func things(_ list: [(String, String, ThingKind)]) -> [Thing] {
            list.map { room, name, kind in
                sequence += 1
                return Thing(id: "thing_seed" + String(format: "%03d", sequence), roomId: "room_\(room)", name: name, kind: kind)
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
                rcdId: rcd.map { "sw_\($0.lowercased())" },
                things: things(list)
            )
        }
        func port(_ n: Int, _ room: String?, _ jack: String, _ device: String, _ poe: Bool = false) -> Port {
            Port(n: n, roomId: room.map { "room_\($0)" }, jack: jack, device: device, poe: poe)
        }

        let switches = [
            sw("Q1", 1, .main, "63 A", "Main switch", nil),
            sw("SPD", 1, .other, "Type 2", "Surge protection", nil, slots: 1),
            sw("FI1", 1, .rcd, "40 A 30 mA", "RCD ground floor", nil),
            sw("F1", 1, .breaker, "B16", "Kitchen sockets", "FI1", [
                ("kitchen", "Counter sockets left", .socket),
                ("kitchen", "Counter sockets right", .socket),
                ("kitchen", "Coffee machine", .appliance)
            ]),
            sw("F2", 1, .breaker, "B16", "Dishwasher", "FI1", [
                ("kitchen", "Dishwasher", .appliance)
            ]),
            sw("F3", 1, .breaker, "3×B16", "Cooktop", "FI1", [
                ("kitchen", "Induction cooktop", .appliance)
            ], slots: 3),
            sw("F4", 1, .breaker, "B16", "Oven", "FI1", [
                ("kitchen", "Oven", .appliance)
            ]),
            sw("FI2", 2, .rcd, "40 A 30 mA", "RCD first floor & basement", nil),
            sw("F5", 2, .breaker, "B10", "Ground floor lights", "FI1", [
                ("hall", "Ceiling light", .light),
                ("kitchen", "Ceiling spots", .light),
                ("living", "Ceiling light", .light),
                ("dining", "Pendant over table", .light),
                ("wc", "Mirror light", .light)
            ]),
            sw("F6", 2, .breaker, "B16", "Living & dining sockets", "FI1", [
                ("living", "TV wall sockets", .socket),
                ("living", "Sofa sockets", .socket),
                ("dining", "Sockets", .socket),
                ("hall", "Sockets", .socket)
            ]),
            sw("F7", 2, .breaker, "B16", "Terrace", "FI1", [
                ("terrace", "Outdoor socket", .socket),
                ("terrace", "Wall lights", .light)
            ]),
            sw("F8", 2, .breaker, "B10", "First floor lights", "FI2", [
                ("landing", "Ceiling light", .light),
                ("bedroom", "Ceiling light", .light),
                ("kids", "Ceiling light", .light),
                ("office", "Ceiling light", .light)
            ]),
            sw("F9", 2, .breaker, "B16", "Bedroom & kids' sockets", "FI2", [
                ("bedroom", "Bedside sockets", .socket),
                ("kids", "Sockets", .socket)
            ]),
            sw("F10", 2, .breaker, "B16", "Bathroom", "FI2", [
                ("bath", "Mirror light", .light),
                ("bath", "Ceiling spots", .light),
                ("bath", "Sockets by the sink", .socket),
                ("bath", "Towel heater", .appliance)
            ]),
            sw("F11", 2, .breaker, "B16", "Office", "FI2", [
                ("office", "Desk sockets", .socket),
                ("office", "Printer", .appliance)
            ]),
            sw("F12", 3, .breaker, "B16", "Washing machine", "FI2", [
                ("laundry", "Washing machine", .appliance)
            ]),
            sw("F13", 3, .breaker, "B16", "Dryer", "FI2", [
                ("laundry", "Dryer", .appliance)
            ]),
            sw("F14", 3, .breaker, "B10", "Basement lights", "FI2", [
                ("utility", "Ceiling light", .light),
                ("laundry", "Ceiling light", .light),
                ("workshop", "Strip lights", .light)
            ]),
            sw("F15", 3, .breaker, "B16", "Workshop sockets", "FI2", [
                ("workshop", "Workbench sockets", .socket),
                ("workshop", "Freezer", .appliance)
            ]),
            sw("F16", 3, .breaker, "B16", "Heating", nil, [
                ("utility", "Heat pump controller", .appliance),
                ("utility", "Circulation pump", .appliance)
            ]),
            sw("F17", 3, .breaker, "B16", "Network cabinet", nil, [
                ("utility", "Network cabinet sockets", .socket)
            ]),
            sw("F18", 3, .breaker, "B6", "Doorbell & smoke detectors", nil, [
                ("hall", "Doorbell transformer", .appliance),
                ("landing", "Smoke detector base", .appliance)
            ]),
            sw("F19", 3, .breaker, "B16", "Spare", "FI2")
        ]

        return Site(
            id: homeID,
            name: "Lindenweg 12",
            updatedAt: "2026-12-01T09:00:00.000Z",
            floors: [
                Floor(id: "floor_basement", name: "Basement", rooms: [
                    Room(id: "room_utility", name: "Utility room"),
                    Room(id: "room_laundry", name: "Laundry"),
                    Room(id: "room_workshop", name: "Workshop")
                ]),
                Floor(id: "floor_ground", name: "Ground floor", rooms: [
                    Room(id: "room_hall", name: "Hall"),
                    Room(id: "room_kitchen", name: "Kitchen"),
                    Room(id: "room_living", name: "Living room"),
                    Room(id: "room_dining", name: "Dining room"),
                    Room(id: "room_wc", name: "Guest WC"),
                    Room(id: "room_terrace", name: "Terrace")
                ]),
                Floor(id: "floor_first", name: "First floor", rooms: [
                    Room(id: "room_landing", name: "Landing"),
                    Room(id: "room_bedroom", name: "Bedroom"),
                    Room(id: "room_kids", name: "Kids' room"),
                    Room(id: "room_bath", name: "Bathroom"),
                    Room(id: "room_office", name: "Office")
                ])
            ],
            panels: [
                Panel(id: "panel_main", name: "Main panel", roomId: "room_utility", rowCount: 3, slotsPerRow: 12, switches: switches)
            ],
            cabinets: [
                Cabinet(id: "cab_main", name: "Network cabinet", roomId: "room_utility", portCount: 24, ports: [
                    port(1, "living", "TV wall left", "TV"),
                    port(2, "living", "TV wall right", "Game console"),
                    port(3, "living", "Ceiling", "Wi-Fi access point", true),
                    port(4, "office", "Desk left", "Desktop PC"),
                    port(5, "office", "Desk right", "Docking station"),
                    port(6, "office", "Window", "Printer"),
                    port(7, "bedroom", "Bedside", ""),
                    port(8, "kids", "Desk", "Laptop dock"),
                    port(9, "landing", "Ceiling", "Wi-Fi access point", true),
                    port(10, "kitchen", "Counter", "Smart speaker"),
                    port(11, "terrace", "Eaves", "Camera garden", true),
                    port(12, "hall", "Front door", "Video doorbell", true),
                    port(13, "workshop", "Workbench", ""),
                    port(14, "utility", "Heat pump", "Heat pump gateway")
                ])
            ]
        )
    }

    public static var gardenHouse: Site {
        Site(
            id: gardenHouseID,
            name: "Garden house",
            updatedAt: "2026-11-20T16:30:00.000Z",
            floors: [
                Floor(id: "floor_garden", name: "Garden house", rooms: [
                    Room(id: "room_gh_workshop", name: "Workshop"),
                    Room(id: "room_gh_storage", name: "Storage")
                ])
            ],
            panels: [
                Panel(id: "panel_garden", name: "Sub-panel", roomId: "room_gh_storage", rowCount: 1, slotsPerRow: 8, switches: [
                    Switch(id: "sw_gh_fi1", code: "FI1", type: .rcd, rating: "40 A 30 mA", label: "RCD", row: 1, slots: 2, rcdId: nil, things: []),
                    Switch(id: "sw_gh_f1", code: "F1", type: .breaker, rating: "B16", label: "Workshop sockets", row: 1, slots: 1, rcdId: "sw_gh_fi1", things: [
                        Thing(id: "thing_gh001", roomId: "room_gh_workshop", name: "Workbench sockets", kind: .socket),
                        Thing(id: "thing_gh002", roomId: "room_gh_workshop", name: "Table saw", kind: .appliance)
                    ]),
                    Switch(id: "sw_gh_f2", code: "F2", type: .breaker, rating: "B10", label: "Lights", row: 1, slots: 1, rcdId: "sw_gh_fi1", things: [
                        Thing(id: "thing_gh003", roomId: "room_gh_workshop", name: "Ceiling light", kind: .light),
                        Thing(id: "thing_gh004", roomId: "room_gh_storage", name: "Ceiling light", kind: .light)
                    ])
                ])
            ],
            cabinets: [
                Cabinet(id: "cab_garden", name: "Switch", roomId: "room_gh_storage", portCount: 4, ports: [
                    Port(n: 1, roomId: "room_gh_workshop", jack: "Wall", device: "Wi-Fi access point", poe: true)
                ])
            ]
        )
    }
}
