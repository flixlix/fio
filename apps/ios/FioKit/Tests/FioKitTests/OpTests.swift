import Foundation
import Testing

@testable import FioKit

struct OpTests {
    func base() -> Site {
        var s = Site.new(name: "Home")
        s.panels = [panel(rows: 2, [module("A1", row: 1), module("A2", row: 2)])]
        return s
    }

    @Test func roomAddAndRemoveUnlinksPoints() throws {
        var s = base()
        let floor = s.floors[0].id
        try s.apply(.roomAdd(floorId: floor, room: Room(id: "room_k", name: "Kitchen")))
        var p = point("Kitchen light")
        p.roomId = "room_k"
        try s.apply(.pointAdd(panelId: "panel_a", moduleId: "mod_a1", points: [p]))
        try s.apply(.roomRemove(roomId: "room_k"))
        #expect(s.floors[0].rooms.isEmpty)
        #expect(s.panels[0].modules[0].points[0].roomId == nil)
    }

    @Test func pointAddRejectsUnknownRoom() {
        var s = base()
        var p = point("Lamp")
        p.roomId = "room_missing"
        #expect(throws: OpError.self) { try s.apply(.pointAdd(panelId: "panel_a", moduleId: "mod_a1", points: [p])) }
    }

    @Test func moduleAddKeepsRowOrderAndGrowsRows() throws {
        var s = base()
        try s.apply(.moduleAdd(panelId: "panel_a", modules: [module("A3", row: 1), module("A4", row: 3)]))
        #expect(s.panels[0].modules.map(\.code) == ["A1", "A3", "A2", "A4"])
        #expect(s.panels[0].rowCount == 3)
    }

    @Test func panelUpdateClampsRows() throws {
        var s = base()
        try s.apply(.panelUpdate(panelId: "panel_a", patch: PanelPatch(rowCount: 1, unitsPerRow: 18)))
        #expect(s.panels[0].modules.allSatisfy { $0.row == 1 })
        #expect(s.panels[0].unitsPerRow == 18)
    }

    @Test func pointMoveAndRemove() throws {
        var s = base()
        try s.apply(.pointAdd(panelId: "panel_a", moduleId: "mod_a1", points: [point("TV", .socket)]))
        try s.apply(.pointMove(panelId: "panel_a", pointId: "pt_tv", toModuleId: "mod_a2", index: 0))
        #expect(s.panels[0].modules[0].points.isEmpty)
        #expect(s.panels[0].modules[1].points.map(\.name) == ["TV"])
        try s.apply(
            .pointUpdate(panelId: "panel_a", moduleId: "mod_a2", pointId: "pt_tv", patch: PointPatch(kind: .appliance)))
        #expect(s.panels[0].modules[1].points[0].kind == .appliance)
        try s.apply(.pointRemove(panelId: "panel_a", moduleId: "mod_a2", pointId: "pt_tv"))
        #expect(s.panels[0].modules[1].points.isEmpty)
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

    @Test func moduleUpdateAndRemove() throws {
        var s = base()
        try s.apply(.moduleUpdate(panelId: "panel_a", moduleId: "mod_a1", patch: ModulePatch(units: 2)))
        #expect(s.panels[0].modules[0].units == 2)
        try s.apply(.moduleRemove(panelId: "panel_a", moduleIds: ["mod_a1"]))
        #expect(s.panels[0].modules.map(\.code) == ["A2"])
        #expect(SiteOp.moduleRemove(panelId: "", moduleIds: []).type == "module.remove")
    }

    @Test func suggestionsComeFromTheUsersOwnNames() {
        let names = ["Bathroom", "Guest bathroom", "Kitchen"]
        #expect(Suggest.matches("bath", in: names) == ["Bathroom", "Guest bathroom"])
        #expect(Suggest.matches("room", in: names) == ["Bathroom", "Guest bathroom"])
        #expect(Suggest.matches("", in: names, excluding: ["kitchen"]) == ["Bathroom", "Guest bathroom"])
        #expect(Suggest.isExact("kitchen ", in: names))
    }
}
