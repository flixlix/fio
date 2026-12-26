import Foundation

extension SeedData {
    public static var gardenHouse: Site {
        Site(
            id: gardenHouseID,
            name: "Garden house",
            updatedAt: "2026-11-20T16:30:00.000Z",
            floors: [
                Floor(
                    id: "floor_garden", name: "Garden house",
                    rooms: [
                        Room(id: "room_gh_workshop", name: "Workshop"),
                        Room(id: "room_gh_storage", name: "Storage"),
                    ])
            ],
            panels: [
                Panel(
                    id: "panel_garden", name: "Sub-panel", roomId: "room_gh_storage", rowCount: 1, slotsPerRow: 8,
                    switches: [
                        Switch(
                            id: "sw_gh_fi1", code: "FI1", type: .rcd, rating: "40 A 30 mA", label: "RCD", row: 1,
                            slots: 2, feederId: nil, things: []),
                        Switch(
                            id: "sw_gh_f1", code: "F1", type: .breaker, rating: "B16", label: "Workshop sockets",
                            row: 1, slots: 1, feederId: "sw_gh_fi1",
                            things: [
                                Thing(
                                    id: "thing_gh001", roomId: "room_gh_workshop", name: "Workbench sockets",
                                    kind: .socket
                                ),
                                Thing(
                                    id: "thing_gh002", roomId: "room_gh_workshop", name: "Table saw", kind: .appliance),
                            ]),
                        Switch(
                            id: "sw_gh_f2", code: "F2", type: .breaker, rating: "B10", label: "Lights", row: 1,
                            slots: 1, feederId: "sw_gh_fi1",
                            things: [
                                Thing(
                                    id: "thing_gh003", roomId: "room_gh_workshop", name: "Ceiling light", kind: .light),
                                Thing(
                                    id: "thing_gh004", roomId: "room_gh_storage", name: "Ceiling light", kind: .light),
                            ]),
                    ])
            ],
            cabinets: [
                Cabinet(
                    id: "cab_garden", name: "Switch", roomId: "room_gh_storage", portCount: 4,
                    ports: [
                        Port(n: 1, roomId: "room_gh_workshop", jack: "Wall", device: "Wi-Fi access point", poe: true)
                    ])
            ]
        )
    }
}
