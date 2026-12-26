import Foundation

public enum SeedData {
    public static let homeID: SiteID = "site_seed"
    public static let gardenHouseID: SiteID = "site_garden"

    public static var sites: [Site] { [home, gardenHouse] }

    public static var home: Site {
        Site(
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
                    switches: homeSwitches)
            ]
        )
    }
}
