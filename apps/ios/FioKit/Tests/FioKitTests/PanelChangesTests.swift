import Testing

@testable import FioKit

struct PanelChangesTests {
    private func home() throws -> Site {
        var oven = sw("A2", row: 1, slots: 2, things: [thing("Oven", .appliance)])
        oven.gap = 1
        let top = panel(rows: 2, width: 6, [sw("A1", row: 1), oven, sw("A3", row: 1, slots: 2), sw("A4", row: 2)])
        let garage = panel("panel_b", rows: 1, [sw("B1", row: 1)])
        let start = site([top, garage])
        return try start.applying(
            start.opsToFeed(from: "sw_a1", ["sw_a4", "sw_b1"]))
    }

    @Test func addingASwitchKeepsWhatFeedsWhat() throws {
        let home = try home()
        let top = home.panels[0]
        let new = RowFill(panel: top, letter: "A").make(row: 1)
        #expect(new.code == "A5")
        for before in [true, false] {
            let after = try home.applying(top.opsToAdd(new, nextTo: top.switches[0], before: before))
            #expect(after.feederIDs == ["sw_a4": "sw_a1", "sw_b1": "sw_a1"])
            #expect(after.panels[0].switches[before ? 0 : 1].id == new.id)
        }
    }

    @Test func aFullRowOnlyTakesASwitchWhereASlotIsEmpty() throws {
        let top = try home().panels[0]
        #expect(!top.hasRoom(nextTo: top.switches[0], before: true))
        #expect(top.hasRoom(nextTo: top.switches[0], before: false))
        #expect(top.hasRoom(nextTo: top.switches[1], before: true))
        #expect(!top.hasRoom(nextTo: top.switches[2], before: false))
        #expect(top.hasRoom(nextTo: top.switches[3], before: false))
    }

    @Test func aPanelNeverGetsSmallerThanWhatIsOnIt() throws {
        let top = try home().panels[0]
        #expect(top.allowedRows == 2...12)
        #expect(top.allowedSlotsPerRow == 6...24)
        #expect(panel(rows: 3, []).allowedRows == 1...12)
    }

    @Test func changesTheCodeStrengthAndSize() throws {
        let home = try home()
        let top = home.panels[0]
        var edits = SwitchEdits(top.switches[3], in: top)
        #expect(edits.ops.isEmpty)
        edits.code = " A7 "
        edits.rating = "B16"
        edits.slots = 2
        edits.gap = 1
        let changed = try home.applying(edits.ops).panels[0].switches[3]
        #expect(changed.code == "A7")
        #expect(changed.rating == "B16")
        #expect(changed.slots == 2)
        #expect(changed.gap == 1)
        #expect(edits.allowedSlots == 1...5)
        #expect(edits.allowedGap == 0...4)
    }

    @Test func aCodeIsNeededAndUsedOnce() throws {
        let top = try home().panels[0]
        var edits = SwitchEdits(top.switches[0], in: top)
        #expect(edits.canSave)
        edits.code = "a2"
        #expect(edits.isCodeTaken)
        #expect(!edits.canSave)
        edits.code = " "
        #expect(!edits.canSave)
    }

    @Test func aFullRowOnlyLetsASwitchUseItsOwnSlots() throws {
        let top = try home().panels[0]
        var edits = SwitchEdits(top.switches[1], in: top)
        #expect(edits.allowedSlots == 1...2)
        edits.slots = 1
        #expect(edits.allowedSlots == 1...2)
        #expect(edits.allowedGap == 0...2)
    }
}

struct ThingEditsTests {
    @Test func changesTheNameKindAndRoom() throws {
        let home = site([panel(rows: 1, [sw("A1", row: 1, things: [thing("Ovn")])])])
        var edits = ThingEdits(home.panels[0].switches[0].things[0], in: home)
        #expect(edits.ops.isEmpty)
        edits.name = " Oven "
        edits.kind = .appliance
        edits.put(inNewRoom: "Kitchen")
        let after = try home.applying(edits.ops)
        let oven = after.panels[0].switches[0].things[0]
        #expect(oven.name == "Oven")
        #expect(oven.kind == .appliance)
        #expect(after.room(id: oven.roomId)?.name == "Kitchen")

        var out = ThingEdits(oven, in: after)
        out.put(inRoom: nil)
        #expect(try after.applying(out.ops).panels[0].switches[0].things[0].roomId == nil)
        out.name = "  "
        #expect(!out.canSave)
    }

    @Test func aNewRoomGoesOnTheFloorTheThingWasOn() throws {
        var home = site([panel(rows: 1, [sw("A1", row: 1, things: [thing("Lamp")])])])
        home.floors = [
            Floor(id: "floor_cellar", name: "Cellar", rooms: []),
            Floor(id: "floor_up", name: "Upstairs", rooms: [Room(id: "room_bath", name: "Bath")]),
        ]
        home.panels[0].switches[0].things[0].roomId = "room_bath"
        var edits = ThingEdits(home.panels[0].switches[0].things[0], in: home)
        edits.put(inNewRoom: "Pantri")
        edits.put(inNewRoom: "Pantry")
        #expect(try home.applying(edits.ops).floors.map { $0.rooms.map(\.name) } == [[], ["Bath", "Pantry"]])
    }

    @Test func aRoomGetsAFloorWhenThereIsNone() throws {
        var home = site([])
        home.floors = []
        let after = try home.applying(home.opsToAdd(Room(id: "room_hall", name: "Hall")))
        #expect(after.floors.map(\.rooms.count) == [1])
    }
}
