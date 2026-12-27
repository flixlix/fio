import FioKit
import Foundation

@MainActor
enum PersonaHome {
    static var repository: any SiteRepository {
        guard ProcessInfo.processInfo.environment["PERSONA_HOME"] != nil else { return Account.shared.repository }
        return InMemorySiteRepository([home])
    }

    private static var home: Site {
        Site(
            id: "site_persona", name: "Home", updatedAt: "2026-12-20T09:00:00.000Z",
            floors: [Floor(id: "floor_1", name: "Ground floor", rooms: [Room(id: "room_hall", name: "Hall"), Room(id: "room_kitchen", name: "Kitchen"), Room(id: "room_living", name: "Living room"), Room(id: "room_bath", name: "Bathroom"), Room(id: "room_bedroom", name: "Bedroom")])],
            panels: [
                Panel(id: "panel_1", name: "Panel", roomId: "room_hall", rowCount: 3, slotsPerRow: 12, switches: switches),
                Panel(id: "panel_2", name: "Garage", roomId: nil, rowCount: 8, slotsPerRow: 18, switches: garage)
            ])
    }

    private static var garage: [Switch] {
        (0..<112).map { n in
            Switch(
                id: "sw_b\(n + 1)", code: "B\(n + 1)", type: n == 0 ? .main : .breaker, rating: "B16",
                label: n == 0 ? "" : "Machine \(n)", row: n / 14 + 1, slots: n % 14 == 0 ? 3 : 1, gap: nil,
                feederId: n % 14 == 0 ? nil : "sw_b\(n / 14 * 14 + 1)", things: [])
        }
    }

    private static var switches: [Switch] {
        [
            Switch(
                id: "sw_a1", code: "A1", type: .main, rating: "C63", label: "Main switch", row: 1,
                slots: 2, gap: nil, feederId: nil, things: []),
            Switch(
                id: "sw_a2", code: "A2", type: .rcd, rating: "40A 30mA", label: "", row: 1,
                slots: 4, gap: nil, feederId: nil, things: []),
            Switch(
                id: "sw_a3", code: "A3", type: .breaker, rating: "B16", label: "Kitchen sockets", row: 1,
                slots: 1, gap: nil, feederId: "sw_a2", things: [Thing(id: "thing_A3_0", roomId: "room_kitchen", name: "Kettle", kind: .socket), Thing(id: "thing_A3_1", roomId: "room_kitchen", name: "Fridge", kind: .appliance)]),
            Switch(
                id: "sw_a4", code: "A4", type: .breaker, rating: "B16", label: "Dishwasher", row: 1,
                slots: 1, gap: nil, feederId: "sw_a2", things: []),
            Switch(
                id: "sw_a5", code: "A5", type: .breaker, rating: "B10", label: "Lights ground floor", row: 1,
                slots: 1, gap: nil, feederId: "sw_a2", things: [Thing(id: "thing_A5_0", roomId: "room_kitchen", name: "Kitchen light", kind: .light), Thing(id: "thing_A5_1", roomId: "room_hall", name: "Hall light", kind: .light)]),
            Switch(
                id: "sw_a6", code: "A6", type: .rcd, rating: "40A 30mA", label: "", row: 2,
                slots: 4, gap: nil, feederId: nil, things: []),
            Switch(
                id: "sw_a7", code: "A7", type: .breaker, rating: "B16", label: "Living room", row: 2,
                slots: 1, gap: nil, feederId: "sw_a6", things: [Thing(id: "thing_A7_0", roomId: "room_living", name: "TV socket", kind: .socket), Thing(id: "thing_A7_1", roomId: "room_living", name: "Floor lamp", kind: .light)]),
            Switch(
                id: "sw_a8", code: "A8", type: .breaker, rating: "B16", label: "Bathroom", row: 2,
                slots: 1, gap: nil, feederId: "sw_a6", things: []),
            Switch(
                id: "sw_a9", code: "A9", type: .breaker, rating: "B16", label: "", row: 2,
                slots: 1, gap: nil, feederId: "sw_a6", things: []),
            Switch(
                id: "sw_a10", code: "A10", type: .breaker, rating: "B10", label: "Bell", row: 2,
                slots: 1, gap: 2, feederId: "sw_a6", things: [Thing(id: "thing_A10_0", roomId: "room_hall", name: "Doorbell", kind: .appliance)]),
            Switch(
                id: "sw_a11", code: "A11", type: .breaker, rating: "C16", label: "Oven", row: 3,
                slots: 3, gap: nil, feederId: nil, things: []),
            Switch(
                id: "sw_a12", code: "A12", type: .breaker, rating: "C16", label: "Heating", row: 3,
                slots: 1, gap: nil, feederId: nil, things: []),
            Switch(
                id: "sw_a13", code: "A13", type: .breaker, rating: "B16", label: "Ar condicionado", row: 3,
                slots: 1, gap: nil, feederId: nil, things: []),
            Switch(
                id: "sw_a14", code: "A14", type: .breaker, rating: "B10", label: "Tomadas quarto grande", row: 3,
                slots: 1, gap: 3, feederId: nil, things: [])
        ]
    }
}
