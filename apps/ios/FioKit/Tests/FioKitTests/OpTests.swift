import Foundation
import Testing

@testable import FioKit

struct OpTests {
    func base() -> Site {
        var s = Site.new(name: "Home")
        s.panels = [panel(rows: 2, [sw("A1", row: 1), sw("A2", row: 2)])]
        return s
    }

    @Test func roomAddAndRemoveUnlinksThings() throws {
        var s = base()
        let floor = s.floors[0].id
        try s.apply(.roomAdd(floorId: floor, room: Room(id: "room_k", name: "Kitchen")))
        var p = thing("Kitchen light")
        p.roomId = "room_k"
        try s.apply(.thingAdd(panelId: "panel_a", switchId: "sw_a1", things: [p]))
        try s.apply(.roomRemove(roomId: "room_k"))
        #expect(s.floors[0].rooms.isEmpty)
        #expect(s.panels[0].switches[0].things[0].roomId == nil)
    }

    @Test func thingAddRejectsUnknownRoom() {
        var s = base()
        var p = thing("Lamp")
        p.roomId = "room_missing"
        #expect(throws: OpError.self) { try s.apply(.thingAdd(panelId: "panel_a", switchId: "sw_a1", things: [p])) }
    }

    @Test func switchAddKeepsRowOrderAndGrowsRows() throws {
        var s = base()
        try s.apply(.switchAdd(panelId: "panel_a", switches: [sw("A3", row: 1), sw("A4", row: 3)]))
        #expect(s.panels[0].switches.map(\.code) == ["A1", "A3", "A2", "A4"])
        #expect(s.panels[0].rowCount == 3)
    }

    @Test func panelUpdateClampsRows() throws {
        var s = base()
        try s.apply(.panelUpdate(panelId: "panel_a", patch: PanelPatch(rowCount: 1, slotsPerRow: 18)))
        #expect(s.panels[0].switches.allSatisfy { $0.row == 1 })
        #expect(s.panels[0].slotsPerRow == 18)
    }

    @Test func thingMoveAndRemove() throws {
        var s = base()
        try s.apply(.thingAdd(panelId: "panel_a", switchId: "sw_a1", things: [thing("TV", .socket)]))
        try s.apply(.thingMove(panelId: "panel_a", thingId: "thing_tv", toSwitchId: "sw_a2", index: 0))
        #expect(s.panels[0].switches[0].things.isEmpty)
        #expect(s.panels[0].switches[1].things.map(\.name) == ["TV"])
        try s.apply(
            .thingUpdate(
                panelId: "panel_a", switchId: "sw_a2", thingId: "thing_tv", patch: ThingPatch(kind: .appliance)))
        #expect(s.panels[0].switches[1].things[0].kind == .appliance)
        try s.apply(.thingRemove(panelId: "panel_a", switchId: "sw_a2", thingId: "thing_tv"))
        #expect(s.panels[0].switches[1].things.isEmpty)
    }

    @Test func floorsAndSiteName() throws {
        var s = base()
        try s.apply(.siteRename(name: "  "))
        #expect(s.name == "Home")
        try s.apply(.siteRename(name: "Lindenweg 12"))
        try s.apply(.floorRename(floorId: s.floors[0].id, name: "Upstairs"))
        try s.apply(.floorAdd(floor: Floor(id: "floor_b", name: "Basement", rooms: []), index: 0))
        #expect(s.name == "Lindenweg 12")
        #expect(s.floors.map(\.name) == ["Basement", "Upstairs"])
    }

    @Test func switchUpdateAndRemove() throws {
        var s = base()
        try s.apply(.switchUpdate(panelId: "panel_a", switchId: "sw_a1", patch: SwitchPatch(slots: 2)))
        #expect(s.panels[0].switches[0].slots == 2)
        try s.apply(.switchRemove(panelId: "panel_a", switchIds: ["sw_a1"]))
        #expect(s.panels[0].switches.map(\.code) == ["A2"])
        #expect(SiteOp.switchRemove(panelId: "", switchIds: []).type == "switch.remove")
    }

    @Test func suggestionsComeFromTheUsersOwnNames() {
        let names = ["Bathroom", "Guest bathroom", "Kitchen"]
        #expect(Suggest.matches("bath", in: names) == ["Bathroom", "Guest bathroom"])
        #expect(Suggest.matches("room", in: names) == ["Bathroom", "Guest bathroom"])
        #expect(Suggest.matches("", in: names, excluding: ["kitchen"]) == ["Bathroom", "Guest bathroom"])
        #expect(Suggest.isExact("kitchen ", in: names))
    }
}
