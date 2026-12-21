import Foundation

public enum SeedData {
    public static let homeID: SiteID = "site_seed"
    public static let gardenHouseID: SiteID = "site_garden"

    public static var sites: [Site] { [home, gardenHouse] }

    public static var home: Site {
        func port(_ n: Int, _ room: String?, _ jack: String, _ device: String, _ poe: Bool = false) -> Port {
            Port(n: n, roomId: room.map { "room_\($0)" }, jack: jack, device: device, poe: poe)
        }
        let switches = homeSwitches

        return Site(
            id: homeID,
            name: "Lindenweg 12",
            updatedAt: "2026-12-01T09:00:00.000Z",
            floors: [
                Floor(
                    id: "floor_basement", name: "Basement",
                    rooms: [
                        Room(id: "room_utility", name: "Utility room"),
                        Room(id: "room_laundry", name: "Laundry"),
                        Room(id: "room_workshop", name: "Workshop"),
                    ]),
                Floor(
                    id: "floor_ground", name: "Ground floor",
                    rooms: [
                        Room(id: "room_hall", name: "Hall"),
                        Room(id: "room_kitchen", name: "Kitchen"),
                        Room(id: "room_living", name: "Living room"),
                        Room(id: "room_dining", name: "Dining room"),
                        Room(id: "room_wc", name: "Guest WC"),
                        Room(id: "room_terrace", name: "Terrace"),
                    ]),
                Floor(
                    id: "floor_first", name: "First floor",
                    rooms: [
                        Room(id: "room_landing", name: "Landing"),
                        Room(id: "room_bedroom", name: "Bedroom"),
                        Room(id: "room_kids", name: "Kids' room"),
                        Room(id: "room_bath", name: "Bathroom"),
                        Room(id: "room_office", name: "Office"),
                    ]),
            ],
            panels: [
                Panel(
                    id: "panel_main", name: "Main panel", roomId: "room_utility", rowCount: 3, slotsPerRow: 12,
                    switches: switches)
            ],
            cabinets: [
                Cabinet(
                    id: "cab_main", name: "Network cabinet", roomId: "room_utility", portCount: 24,
                    ports: [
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
                        port(14, "utility", "Heat pump", "Heat pump gateway"),
                    ])
            ]
        )
    }
}
