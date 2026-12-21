import Foundation
import Testing
@testable import FioKit

func sw(_ code: String, _ type: SwitchType = .breaker, row: Int, slots: Int? = nil, things: [Thing] = []) -> Switch {
    Switch(id: "mod_\(code.lowercased())", code: code, type: type, rating: "", label: "", row: row, slots: slots ?? Codes.defaultSlots(type), rcdId: nil, things: things)
}

func thing(_ name: String, _ kind: ThingKind = .light) -> Thing {
    Thing(id: "pt_\(FioText.slug(name))", roomId: nil, name: name, kind: kind)
}

func panel(_ id: String = "panel_a", rows: Int, width: Int = 12, _ switches: [Switch]) -> Panel {
    Panel(id: id, name: "Main panel", roomId: nil, rowCount: rows, slotsPerRow: width, switches: switches)
}

func site(_ panels: [Panel]) -> Site {
    var s = Site.new(name: "Home")
    s.panels = panels
    return s
}

struct CodeTests {
    @Test func nextCodeCountsUpWithThePanelLetter() {
        #expect(Codes.nextCode([], prefix: "A") == "A1")
        #expect(Codes.nextCode(["A1", "A2", "A10", "B4"], prefix: "A") == "A11")
        #expect(Codes.nextCode(["a3"], prefix: "A") == "A4")
        #expect(Codes.nextCode(["A1", "B4"], prefix: "B") == "B5")
        #expect(Codes.nextCode(["F1", "FI1"], prefix: "F") == "F2")
        #expect(Codes.nextCodes(["A6"], prefix: "A", count: 3) == ["A7", "A8", "A9"])
    }

    @Test func splitCodeMatchesCore() {
        #expect(Codes.splitCode("A12").prefix == "A")
        #expect(Codes.splitCode("A12").n == 12)
        #expect(Codes.splitCode(" FI2 ").prefix == "FI")
        #expect(Codes.splitCode("Main").n == nil)
    }

    @Test func compareCodesIsNumeric() {
        let sorted = ["A10", "A2", "a1", "B1"].sorted { Codes.compareCodes($0, $1) == .orderedAscending }
        #expect(sorted == ["a1", "A2", "A10", "B1"])
    }

    @Test func defaultsMatchCore() {
        #expect(SwitchType.allCases.map(Codes.defaultSlots) == [1, 2, 3, 1])
        #expect(Codes.defaultRating(.rcd) == "40 A 30 mA")
        #expect(Codes.defaultRating(.other) == "")
    }

    @Test func panelLetters() {
        #expect(Codes.panelLetter(at: 0) == "A")
        #expect(Codes.panelLetter(at: 1) == "B")
        #expect(Codes.panelLetter(at: 25) == "Z")
        #expect(Codes.panelLetter(at: 26) == "AA")
    }

    @Test func idsLookLikeCore() {
        let id = FioID.make("mod")
        #expect(id.hasPrefix("mod_"))
        #expect(id.count == 14)
    }
}

struct PositionTests {
    @Test func ordinals() {
        #expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 111].map(Position.ordinal) == ["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "23rd", "111th"])
    }

    @Test func oneRowHasNoRowName() {
        let p = panel(rows: 1, [sw("A1", row: 1), sw("A2", row: 1)])
        #expect(Position.describe(p.switches[1], in: p) == "The 2nd switch from the left.")
    }

    @Test func threeRowsUseTopMiddleBottom() {
        let p = panel(rows: 3, [sw("A1", .main, row: 1), sw("A10", .rcd, row: 2), sw("A11", row: 2), sw("A20", row: 3)])
        #expect(Position.describe(p.switches[0], in: p) == "Top row, the 1st switch from the left.")
        #expect(Position.describe(p.switches[2], in: p) == "Middle row, the 2nd switch from the left.")
        #expect(Position.short(p.switches[2], in: p) == "middle row, 2nd from the left")
        #expect(Position.describe(p.switches[3], in: p) == "Bottom row, the 1st switch from the left.")
    }

    @Test func twoRowsHaveNoMiddle() {
        let p = panel(rows: 2, [sw("A1", row: 1), sw("A2", row: 2)])
        #expect(Position.describe(p.switches[1], in: p) == "Bottom row, the 1st switch from the left.")
    }

    @Test func eightRowsCountRows() {
        let p = panel(rows: 8, [sw("A1", row: 5)])
        #expect(Position.describe(p.switches[0], in: p) == "Row 5 of 8, the 1st switch from the left.")
        #expect(Position.stepper(5, of: 8) == "Row 5 of 8")
    }

    @Test func countsSwitchesNotSlots() {
        let p = panel(rows: 1, width: 24, [sw("A1", .main, row: 1), sw("A2", .rcd, row: 1), sw("A3", row: 1)])
        #expect(Position.describe(p.switches[2], in: p) == "The 3rd switch from the left.")
    }

    @Test func wideRows() {
        let mods = (1...24).map { sw("A\($0)", row: 1) }
        let p = panel(rows: 1, width: 24, mods)
        #expect(Position.short(p.switches[23], in: p) == "24th from the left")
    }
}

struct MappingTests {
    let p = panel(rows: 2, [
        sw("A1", .main, row: 1),
        sw("A2", .rcd, row: 1),
        sw("A3", row: 1, things: [thing("Hall light")]),
        sw("A4", row: 1),
        sw("A5", .other, row: 1),
        sw("A6", row: 2),
    ])

    @Test func nextSwitchSkipsMainRCDAndMapped() {
        let m = Mapping(site: site([p]), state: MappingState())
        #expect(m.nextSwitch(in: p)?.code == "A4")
        #expect(m.totalCount() == 4)
        #expect(m.mappedCount() == 1)
    }

    @Test func checkedButEmptyCountsAsMapped() {
        let m = Mapping(site: site([p]), state: MappingState(checked: ["mod_a4", "mod_a5"]))
        #expect(m.nextSwitch(in: p)?.code == "A6")
        #expect(m.mappedCount() == 3)
    }

    @Test func nextSwitchFinishesOnePanelThenOffersTheNext() {
        let second = panel("panel_b", rows: 1, [sw("B1", row: 1)])
        let done = MappingState(checked: ["mod_a4", "mod_a5", "mod_a6"])
        let m = Mapping(site: site([p, second]), state: done)
        #expect(m.nextSwitch(preferring: "panel_a") == SwitchRef(panelId: "panel_b", switchId: "mod_b1"))
        let fresh = Mapping(site: site([p, second]), state: MappingState())
        #expect(fresh.nextSwitch(preferring: "panel_b")?.switchId == "mod_b1")
        #expect(fresh.nextSwitch(preferring: nil)?.switchId == "mod_a4")
    }

    @Test func flipOrderPutsHunchFirstThenUnmappedThenMappedThenMainAndRCDs() {
        let m = Mapping(site: site([p]), state: MappingState(checked: ["mod_a5"]))
        let codes = m.flipOrder(hunch: SwitchRef(panelId: "panel_a", switchId: "mod_a6")).compactMap { m.site.sw($0)?.code }
        #expect(codes == ["A6", "A4", "A3", "A5", "A1", "A2"])
        let noHunch = m.flipOrder().compactMap { m.site.sw($0)?.code }
        #expect(noHunch == ["A4", "A6", "A3", "A5", "A1", "A2"])
    }

    @Test func findsTheOwnerOfANamedThing() {
        let m = Mapping(site: site([p]), state: MappingState())
        #expect(m.owner(ofThingNamed: " hall LIGHT ")?.0.switchId == "mod_a3")
        #expect(m.owner(ofThingNamed: "Garden light") == nil)
    }

    @Test func openItems() {
        let thing = PendingThing(id: "pt_tv", name: "Socket behind the TV", kind: .socket)
        let m = Mapping(site: site([p]), state: MappingState(checked: ["mod_a4"], pending: [thing]))
        #expect(m.open == [
            .nothingAttached(SwitchRef(panelId: "panel_a", switchId: "mod_a4"), code: "A4"),
            .notChecked(SwitchRef(panelId: "panel_a", switchId: "mod_a5"), code: "A5"),
            .notChecked(SwitchRef(panelId: "panel_a", switchId: "mod_a6"), code: "A6"),
            .thingWithoutSwitch(thing),
        ])
    }

    @Test func stateRoundTrips() throws {
        let state = MappingState(checked: ["mod_a4"], pending: [PendingThing(id: "pt_1", name: "TV", kind: .socket)])
        let data = try JSONEncoder().encode(state)
        #expect(try JSONDecoder().decode(MappingState.self, from: data) == state)
    }
}

struct RowFillTests {
    @Test func addsWithTheNextCodeAndDefaultWidth() {
        let fill = RowFill(panel: panel(rows: 3, [sw("A1", .main, row: 1)]), letter: "A")
        let rcd = fill.make(.rcd, row: 1)
        #expect(rcd.code == "A2")
        #expect(rcd.slots == 2)
        #expect(rcd.rating == "40 A 30 mA")
        #expect(fill.freeSlots(inRow: 1) == 9)
    }

    @Test func fillTheRestUsesEveryFreeSlot() {
        let fill = RowFill(panel: panel(rows: 3, [sw("A1", .main, row: 1), sw("A2", .rcd, row: 1)]), letter: "A")
        #expect(fill.fillRest(row: 1).map(\.code) == ["A3", "A4", "A5", "A6", "A7", "A8", "A9"])
        #expect(fill.fillRest(row: 2).count == 12)
    }

    @Test func widthChangeCannotOverfill() {
        let p = panel(rows: 1, width: 4, [sw("A1", row: 1), sw("A2", .rcd, row: 1)])
        let fill = RowFill(panel: p, letter: "A")
        #expect(fill.allowedSlots(for: p.switches[1]) == 1...3)
        #expect(!fill.canAdd(.rcd, row: 1))
        #expect(fill.canAdd(.breaker, row: 1))
    }
}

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
        try s.apply(.thingAdd(panelId: "panel_a", switchId: "mod_a1", things: [p]))
        try s.apply(.roomRemove(roomId: "room_k"))
        #expect(s.floors[0].rooms.isEmpty)
        #expect(s.panels[0].switches[0].things[0].roomId == nil)
    }

    @Test func thingAddRejectsUnknownRoom() {
        var s = base()
        var p = thing("Lamp")
        p.roomId = "room_missing"
        #expect(throws: OpError.self) { try s.apply(.thingAdd(panelId: "panel_a", switchId: "mod_a1", things: [p])) }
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
        try s.apply(.thingAdd(panelId: "panel_a", switchId: "mod_a1", things: [thing("TV", .socket)]))
        try s.apply(.thingMove(panelId: "panel_a", thingId: "pt_tv", toSwitchId: "mod_a2", index: 0))
        #expect(s.panels[0].switches[0].things.isEmpty)
        #expect(s.panels[0].switches[1].things.map(\.name) == ["TV"])
        try s.apply(.thingUpdate(panelId: "panel_a", switchId: "mod_a2", thingId: "pt_tv", patch: ThingPatch(kind: .appliance)))
        #expect(s.panels[0].switches[1].things[0].kind == .appliance)
        try s.apply(.thingRemove(panelId: "panel_a", switchId: "mod_a2", thingId: "pt_tv"))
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
        try s.apply(.switchUpdate(panelId: "panel_a", switchId: "mod_a1", patch: SwitchPatch(slots: 2)))
        #expect(s.panels[0].switches[0].slots == 2)
        try s.apply(.switchRemove(panelId: "panel_a", switchIds: ["mod_a1"]))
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
