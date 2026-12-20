import Foundation

public enum SeedData {
    public static let homeID: SiteID = "sonnenweg-12"
    public static let gardenHouseID: SiteID = "garden-house"

    public static var sites: [(id: SiteID, snapshot: SiteSnapshot)] {
        [(homeID, home), (gardenHouseID, gardenHouse)]
    }

    public static let home = SiteSnapshot(
        site: Site(
            name: "Sonnenweg 12",
            portCount: 24,
            floors: [
                Floor(name: "Basement", rooms: ["Utility room", "Laundry"]),
                Floor(name: "Ground floor", rooms: ["Hallway", "Kitchen", "Dining room", "Living room", "Guest WC"]),
                Floor(name: "First floor", rooms: ["Landing", "Bedroom", "Kids' room", "Office", "Bathroom"]),
                Floor(name: "Outside", rooms: ["Front door", "Terrace", "Garden"])
            ]
        ),
        modules: [
            Module(id: "q1", code: "Q1", type: .main, rating: "3×63 A", label: "Main switch", row: 1, pos: 1, units: 3, rcd: nil, points: []),
            Module(id: "spd", code: "SPD", type: .other, rating: "Type 2", label: "Surge protection", row: 1, pos: 2, units: 4, rcd: nil, points: []),
            Module(id: "f15", code: "F15", type: .breaker, rating: "3×B16", label: "Hob", row: 1, pos: 3, units: 3, rcd: "fi1", points: [
                Point(room: "Kitchen", name: "Hob", kind: .appliance)
            ]),
            Module(id: "f16", code: "F16", type: .breaker, rating: "B16", label: "Network cabinet", row: 1, pos: 4, units: 1, rcd: "fi2", points: [
                Point(room: "Utility room", name: "Network cabinet", kind: .appliance)
            ]),
            Module(id: "f17", code: "F17", type: .breaker, rating: "B6", label: "Smoke alarms and doorbell", row: 1, pos: 5, units: 1, rcd: nil, points: [
                Point(room: "Hallway", name: "Doorbell transformer", kind: .appliance),
                Point(room: "Landing", name: "Smoke alarm base", kind: .appliance)
            ]),

            Module(id: "fi1", code: "FI1", type: .rcd, rating: "40 A 30 mA", label: "RCD ground floor", row: 2, pos: 1, units: 4, rcd: nil, points: []),
            Module(id: "f1", code: "F1", type: .breaker, rating: "B16", label: "Kitchen sockets", row: 2, pos: 2, units: 1, rcd: "fi1", points: [
                Point(room: "Kitchen", name: "Worktop sockets left", kind: .socket),
                Point(room: "Kitchen", name: "Worktop sockets right", kind: .socket),
                Point(room: "Kitchen", name: "Coffee machine", kind: .appliance)
            ]),
            Module(id: "f2", code: "F2", type: .breaker, rating: "B10", label: "Kitchen and dining lights", row: 2, pos: 3, units: 1, rcd: "fi1", points: [
                Point(room: "Kitchen", name: "Ceiling light", kind: .light),
                Point(room: "Kitchen", name: "Under-cabinet lights", kind: .light),
                Point(room: "Dining room", name: "Pendant light", kind: .light)
            ]),
            Module(id: "f3", code: "F3", type: .breaker, rating: "B16", label: "Dishwasher", row: 2, pos: 4, units: 1, rcd: "fi1", points: [
                Point(room: "Kitchen", name: "Dishwasher", kind: .appliance)
            ]),
            Module(id: "f4", code: "F4", type: .breaker, rating: "B16", label: "Living and dining sockets", row: 2, pos: 5, units: 1, rcd: "fi1", points: [
                Point(room: "Living room", name: "TV wall sockets", kind: .socket),
                Point(room: "Living room", name: "Sofa sockets", kind: .socket),
                Point(room: "Dining room", name: "Sockets", kind: .socket)
            ]),
            Module(id: "f5", code: "F5", type: .breaker, rating: "B10", label: "Ground floor lights", row: 2, pos: 6, units: 1, rcd: "fi1", points: [
                Point(room: "Living room", name: "Ceiling light", kind: .light),
                Point(room: "Living room", name: "Wall lights", kind: .light),
                Point(room: "Hallway", name: "Ceiling lights", kind: .light),
                Point(room: "Guest WC", name: "Mirror light", kind: .light),
                Point(room: "Front door", name: "Porch light", kind: .light)
            ]),
            Module(id: "f6", code: "F6", type: .breaker, rating: "B16", label: "Hallway and guest WC sockets", row: 2, pos: 7, units: 1, rcd: "fi1", points: [
                Point(room: "Hallway", name: "Sockets", kind: .socket),
                Point(room: "Guest WC", name: "Socket", kind: .socket)
            ]),
            Module(id: "f7", code: "F7", type: .breaker, rating: "B16", label: "Oven", row: 2, pos: 8, units: 1, rcd: "fi1", points: [
                Point(room: "Kitchen", name: "Oven", kind: .appliance)
            ]),

            Module(id: "fi2", code: "FI2", type: .rcd, rating: "40 A 30 mA", label: "RCD upstairs and basement", row: 3, pos: 1, units: 4, rcd: nil, points: []),
            Module(id: "f8", code: "F8", type: .breaker, rating: "B16", label: "Bathroom", row: 3, pos: 2, units: 1, rcd: "fi2", points: [
                Point(room: "Bathroom", name: "Sockets", kind: .socket),
                Point(room: "Bathroom", name: "Towel radiator", kind: .appliance)
            ]),
            Module(id: "f9", code: "F9", type: .breaker, rating: "B10", label: "First floor lights", row: 3, pos: 3, units: 1, rcd: "fi2", points: [
                Point(room: "Landing", name: "Ceiling light", kind: .light),
                Point(room: "Bedroom", name: "Ceiling light", kind: .light),
                Point(room: "Kids' room", name: "Ceiling light", kind: .light),
                Point(room: "Office", name: "Ceiling light", kind: .light),
                Point(room: "Bathroom", name: "Ceiling light", kind: .light),
                Point(room: "Bathroom", name: "Mirror light", kind: .light)
            ]),
            Module(id: "f10", code: "F10", type: .breaker, rating: "B16", label: "Bedroom sockets", row: 3, pos: 4, units: 1, rcd: "fi2", points: [
                Point(room: "Bedroom", name: "Bedside sockets", kind: .socket),
                Point(room: "Bedroom", name: "Wardrobe socket", kind: .socket)
            ]),
            Module(id: "f11", code: "F11", type: .breaker, rating: "B16", label: "Kids' room sockets", row: 3, pos: 5, units: 1, rcd: "fi2", points: [
                Point(room: "Kids' room", name: "Desk sockets", kind: .socket),
                Point(room: "Kids' room", name: "Bed sockets", kind: .socket)
            ]),
            Module(id: "f12", code: "F12", type: .breaker, rating: "B16", label: "Office sockets", row: 3, pos: 6, units: 1, rcd: "fi2", points: [
                Point(room: "Office", name: "Desk sockets", kind: .socket),
                Point(room: "Office", name: "Printer socket", kind: .socket)
            ]),
            Module(id: "f13", code: "F13", type: .breaker, rating: "B16", label: "Washing machine and dryer", row: 3, pos: 7, units: 1, rcd: "fi2", points: [
                Point(room: "Laundry", name: "Washing machine", kind: .appliance),
                Point(room: "Laundry", name: "Tumble dryer", kind: .appliance)
            ]),
            Module(id: "f14", code: "F14", type: .breaker, rating: "B16", label: "Basement", row: 3, pos: 8, units: 1, rcd: "fi2", points: [
                Point(room: "Utility room", name: "Ceiling light", kind: .light),
                Point(room: "Utility room", name: "Sockets", kind: .socket),
                Point(room: "Laundry", name: "Ceiling light", kind: .light),
                Point(room: "Laundry", name: "Sockets", kind: .socket)
            ]),
            Module(id: "f18", code: "F18", type: .breaker, rating: "B16", label: "Garden and terrace", row: 3, pos: 9, units: 1, rcd: "fi2", points: [
                Point(room: "Terrace", name: "Wall light", kind: .light),
                Point(room: "Terrace", name: "Outdoor socket", kind: .socket),
                Point(room: "Garden", name: "Shed socket", kind: .socket),
                Point(room: "Garden", name: "Path lights", kind: .light)
            ])
        ],
        ports: [
            Port(n: 1, room: "Living room", jack: "TV wall left", device: "TV", poe: false),
            Port(n: 2, room: "Living room", jack: "TV wall right", device: "Game console", poe: false),
            Port(n: 3, room: "Living room", jack: "Sofa", device: "", poe: false),
            Port(n: 4, room: "Office", jack: "Desk left", device: "Laptop dock", poe: false),
            Port(n: 5, room: "Office", jack: "Desk right", device: "Printer", poe: false),
            Port(n: 6, room: "Kids' room", jack: "Desk", device: "PC", poe: false),
            Port(n: 7, room: "Bedroom", jack: "Bedside", device: "", poe: false),
            Port(n: 8, room: "Hallway", jack: "Ceiling", device: "Wi-Fi access point", poe: true),
            Port(n: 9, room: "Landing", jack: "Ceiling", device: "Wi-Fi access point", poe: true),
            Port(n: 10, room: "Front door", jack: "Wall", device: "Video doorbell", poe: true),
            Port(n: 11, room: "Garden", jack: "Shed wall", device: "Camera", poe: true),
            Port(n: 12, room: "Kitchen", jack: "Worktop", device: "Smart speaker", poe: false),
            Port(n: 13, room: "Utility room", jack: "Wall", device: "Solar inverter", poe: false),
            Port(n: 14, room: "Terrace", jack: "Wall", device: "Camera", poe: true)
        ]
    )

    public static let gardenHouse = SiteSnapshot(
        site: Site(
            name: "Garden house",
            portCount: 4,
            floors: [Floor(name: "Garden house", rooms: ["Workshop", "Storage"])]
        ),
        modules: [
            Module(id: "fi1", code: "FI1", type: .rcd, rating: "40 A 30 mA", label: "RCD", row: 1, pos: 1, units: 4, rcd: nil, points: []),
            Module(id: "f1", code: "F1", type: .breaker, rating: "B16", label: "Workshop sockets", row: 1, pos: 2, units: 1, rcd: "fi1", points: [
                Point(room: "Workshop", name: "Workbench sockets", kind: .socket),
                Point(room: "Workshop", name: "Table saw", kind: .appliance)
            ]),
            Module(id: "f2", code: "F2", type: .breaker, rating: "B10", label: "Lights", row: 1, pos: 3, units: 1, rcd: "fi1", points: [
                Point(room: "Workshop", name: "Ceiling light", kind: .light),
                Point(room: "Storage", name: "Ceiling light", kind: .light)
            ])
        ],
        ports: [
            Port(n: 1, room: "Workshop", jack: "Wall", device: "Wi-Fi access point", poe: true)
        ]
    )
}
