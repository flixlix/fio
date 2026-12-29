import Foundation
import Testing

@testable import FioKit

struct MovingTests {
    let f1 = SwitchRef(panelId: "panel_a", switchId: "sw_f1")
    let f2 = SwitchRef(panelId: "panel_a", switchId: "sw_f2")
    let g1 = SwitchRef(panelId: "panel_b", switchId: "sw_g1")

    func home(label: String = "Dishwasher") -> Site {
        var dishwasher = sw("F2", row: 1, things: [thing("Dishwasher", .appliance)])
        dishwasher.label = label
        return site([
            panel(rows: 1, [sw("F1", row: 1, things: [thing("Kettle", .appliance)]), dishwasher]),
            panel("panel_b", rows: 1, [sw("G1", row: 1)]),
        ])
    }

    @Test func movingClearsALabelThatOnlyNamedTheThing() throws {
        let before = home()
        let after = try before.applying(before.opsToMove(thingID: "thing_dishwasher", to: f1))
        #expect(after.sw(f1)?.things.map(\.name) == ["Kettle", "Dishwasher"])
        #expect(after.sw(f2)?.things.isEmpty == true)
        #expect(after.sw(f2)?.label.isEmpty == true)
    }

    @Test func movingKeepsAnyOtherLabel() throws {
        let before = home(label: "Kitchen appliances")
        let after = try before.applying(before.opsToMove(thingID: "thing_dishwasher", to: f1))
        #expect(after.sw(f2)?.label == "Kitchen appliances")
    }

    @Test func movesToAnotherPanel() throws {
        let before = home()
        let after = try before.applying(before.opsToMove(thingID: "thing_dishwasher", to: g1))
        #expect(after.sw(g1)?.things.map(\.id) == ["thing_dishwasher"])
        #expect(after.sw(f2)?.things.isEmpty == true)
        #expect(after.sw(f2)?.label.isEmpty == true)
    }

    @Test func movingToTheSameSwitchDoesNothing() {
        #expect(home().opsToMove(thingID: "thing_dishwasher", to: f2).isEmpty)
        #expect(home().opsToMove(thingID: "thing_gone", to: f1).isEmpty)
    }

    @Test func movingClearsALabelContainedInTheName() throws {
        let before = home(label: "washer")
        let after = try before.applying(before.opsToMove(thingID: "thing_dishwasher", to: f1))
        #expect(after.sw(f2)?.label.isEmpty == true)
    }

    @Test func arrivingClearsALabelThatWouldHideTheThing() throws {
        for (label, expected) in [("Spare", ""), ("Nothing found", ""), ("kettle", ""), ("Counter", "Counter")] {
            var before = home()
            before.panels[0].switches[0].label = label
            let moved = try before.applying(before.opsToMove(thingID: "thing_dishwasher", to: f1))
            #expect(moved.sw(f1)?.label == expected)
            let added = try before.applying(before.opsToAdd(thing("Toaster", .appliance), to: f1))
            #expect(added.sw(f1)?.label == expected)
        }
    }

    @Test func onlyAnEmptyUnlabelledSwitchIsNothingFound() throws {
        let before = home()
        #expect(before.opsToMarkNothingFound(f2).isEmpty)
        let after = try before.applying(before.opsToMarkNothingFound(g1))
        #expect(after.sw(g1)?.isNothingFound == true)
        #expect(after.opsToMarkNothingFound(g1).isEmpty)
    }

    @Test func keepsTheWordsOnThePanelOfASwitchNobodyKnows() throws {
        let unknown = try home().applying(home().opsToMarkNothingFound(g1))
        #expect(unknown.sw(g1)?.panelWords.isEmpty == true)
        #expect(unknown.opsToWrite(panelWords: " ", on: g1).isEmpty)
        let named = try unknown.applying(unknown.opsToWrite(panelWords: " Reserva ", on: g1))
        #expect(named.sw(g1)?.label == "Reserva")
        #expect(named.sw(g1)?.things.isEmpty == true)
        #expect(named.opsToMarkNothingFound(g1).isEmpty)
        let mapping = Mapping(site: named, state: MappingState(checked: [g1.switchId]))
        #expect(named.sw(g1).map(mapping.needsTrying) == false)
        #expect(mapping.open.contains(.nothingAttached(g1, code: named.sw(g1)?.code ?? "")))
    }

    @Test func findsTheRoomInAName() {
        var home = home()
        home.floors[0].rooms = ["Hall", "Room", "Living room"].map { Room(id: "room_\(FioText.slug($0))", name: $0) }
        #expect(home.roomNamed(in: "hall light")?.name == "Hall")
        #expect(home.roomNamed(in: "Living room lamp")?.name == "Living room")
        #expect(home.roomNamed(in: "Challenge lamp") == nil)
        #expect(home.roomNamed(in: "") == nil)
    }

    @Test func removingClearsTheLabelToo() throws {
        let before = home(label: "dishwasher")
        let after = try before.applying(before.opsToRemove(thingID: "thing_dishwasher"))
        #expect(after.sw(f2)?.things.isEmpty == true)
        #expect(after.sw(f2)?.label.isEmpty == true)
    }
}

struct OthersToTryTests {
    func placed(_ name: String, _ room: String) -> Thing {
        Thing(id: "thing_\(FioText.slug(name))", roomId: room, name: name, kind: .socket)
    }

    @Test func sameRoomFirstAndNearestFirst() {
        let washer = placed("Dishwasher", "room_kitchen")
        let p = panel(
            rows: 2,
            [
                sw("Q1", .main, row: 1),
                sw("F1", row: 1, things: [placed("Counter", "room_kitchen")]),
                sw("F2", row: 1, things: [placed("Desk", "room_office")]),
                sw("F3", row: 1, things: [washer]),
                sw("F4", row: 2, things: [placed("Oven", "room_kitchen")]),
            ])
        let index = SiteIndex(site([p]))
        #expect(index.othersToTry(insteadOf: p.switches[3], for: [washer]).map(\.code) == ["F4", "F1"])
    }

    @Test func neighboursWhenTheRoomIsUnknown() {
        let p = panel(
            rows: 1, [sw("Q1", .main, row: 1), sw("F1", row: 1), sw("F2", row: 1), sw("F3", row: 1), sw("F4", row: 1)])
        let index = SiteIndex(site([p]))
        #expect(index.othersToTry(insteadOf: p.switches[2], for: [], limit: 2).map(\.code) == ["F1", "F3"])
    }

    @Test func aPanelKnowsItsOtherMainSwitch() {
        let p = panel(rows: 1, [sw("A1", .main, row: 1), sw("A2", row: 1)])
        let s = site([p])
        let refs = p.switches.map { SwitchRef(panelId: p.id, switchId: $0.id) }
        #expect(s.mainSwitch(besides: refs[1])?.code == "A1")
        #expect(s.mainSwitch(besides: refs[0]) == nil)
    }

    @Test func codesReadAsRanges() {
        #expect(Lookup.codes(["F1", "F2", "F3", "F4"].map { sw($0, row: 1) }) == "F1 to F4")
        #expect(Lookup.codes(["F1", "F2"].map { sw($0, row: 1) }) == "F1 and F2")
        #expect(Lookup.codes(["F1", "F2", "F3", "F6", "G1"].map { sw($0, row: 1) }) == "F1 to F3, F6 and G1")
        #expect(Lookup.codes([]).isEmpty)
    }
}
