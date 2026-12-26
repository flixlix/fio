import Foundation
import Testing

@testable import FioKit

func sw(_ code: String, _ type: SwitchType = .breaker, row: Int, slots: Int? = nil, things: [Thing] = []) -> Switch {
    Switch(
        id: "sw_\(code.lowercased())", code: code, type: type, rating: "", label: "", row: row,
        slots: slots ?? Codes.defaultSlots(type), feederId: nil, things: things)
}

func thing(_ name: String, _ kind: ThingKind = .light) -> Thing {
    Thing(id: "thing_\(FioText.slug(name))", roomId: nil, name: name, kind: kind)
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
        #expect(Codes.defaultRating(.breaker).isEmpty)
        #expect(Codes.defaultRating(.other).isEmpty)
    }

    @Test func panelLetters() {
        #expect(Codes.panelLetter(at: 0) == "A")
        #expect(Codes.panelLetter(at: 1) == "B")
        #expect(Codes.panelLetter(at: 25) == "Z")
        #expect(Codes.panelLetter(at: 26) == "AA")
    }

    @Test func idsLookLikeCore() {
        let id = FioID.make("sw")
        #expect(id.hasPrefix("sw_"))
        #expect(id.count == 13)
    }
}

struct PositionTests {
    @Test func ordinals() {
        #expect(
            [1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 111].map(Position.ordinal) == [
                "1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "23rd", "111th",
            ])
    }

    @Test func oneRowHasNoRowName() {
        let p = panel(rows: 1, [sw("A1", row: 1), sw("A2", row: 1)])
        #expect(Position.describe(p.switches[1], in: p) == "The 2nd switch from the left.")
    }

    @Test func threeRowsUseTopMiddleBottom() {
        let p = panel(
            rows: 3,
            [sw("A1", .main, row: 1), sw("A10", .rcd, row: 2), sw("A11", row: 2), sw("A20", row: 3)])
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
        let p = panel(
            rows: 1, width: 24, [sw("A1", .main, row: 1), sw("A2", .rcd, row: 1), sw("A3", row: 1)])
        #expect(Position.describe(p.switches[2], in: p) == "The 3rd switch from the left.")
    }

    @Test func wideRows() {
        let mods = (1...24).map { sw("A\($0)", row: 1) }
        let p = panel(rows: 1, width: 24, mods)
        #expect(Position.short(p.switches[23], in: p) == "24th from the left")
    }
}

struct MappingTests {
    let p = panel(
        rows: 2,
        [
            sw("A1", .main, row: 1),
            sw("A2", .rcd, row: 1),
            sw("A3", row: 1, things: [thing("Hall light")]),
            sw("A4", row: 1),
            sw("A5", .other, row: 1),
            sw("A6", row: 2),
        ])

    @Test func nextSwitchSkipsMappedAndTheMainSwitch() {
        let m = Mapping(site: site([p]), state: MappingState())
        #expect(m.nextSwitch(after: nil)?.switchId == "sw_a2")
        #expect(m.totalCount() == 6)
        #expect(m.mappedCount() == 2)
    }

    @Test func goesOnFromTheLastSwitchToAnRCDBeforeAnEarlierGap() {
        let top = (1...11).map { sw("A\($0)", row: 1, things: $0 == 9 ? [] : [thing("Lamp \($0)")]) }
        let bottom =
            (12...15).map { sw("A\($0)", row: 2, things: [thing("Lamp \($0)")]) }
            + [sw("A16", .rcd, row: 2, slots: 4), sw("A17", .rcd, row: 2, slots: 4)]
        let home = site([panel(rows: 2, top + bottom)])
        func at(_ n: Int) -> SwitchRef { SwitchRef(panelId: "panel_a", switchId: "sw_a\(n)") }
        let m = Mapping(site: home, state: MappingState())
        #expect(m.totalCount() == 17)
        #expect(m.nextSwitch(after: at(14), besides: "sw_a14") == at(16))
        #expect(m.nextSwitch(after: at(15), besides: "sw_a15") == at(16))
        #expect(!m.goesBack(to: at(16), from: at(15)))
        let done = Mapping(site: home, state: MappingState(checked: ["sw_a16"], feedsOthers: ["sw_a17"]))
        #expect(done.nextSwitch(after: at(17)) == at(9))
        #expect(done.goesBack(to: at(9), from: at(17)))
        #expect(done.mappedCount() == 16)
        #expect(!done.open.contains { $0 == .nothingAttached(at(17), code: "A17") })
    }

    @Test func staysOnASwitchThatWasLeftHalfway() {
        let row = panel(rows: 1, [sw("A1", row: 1), sw("A2", row: 1), sw("A3", row: 1)])
        let m = Mapping(site: site([row]), state: MappingState())
        let second = SwitchRef(panelId: "panel_a", switchId: "sw_a2")
        #expect(m.nextSwitch(after: second) == second)
    }

    @Test func followsTheRowsNotTheStoredOrder() {
        let mixed = panel(rows: 2, [sw("A3", row: 2), sw("A1", row: 1), sw("A2", row: 1)])
        let m = Mapping(site: site([mixed]), state: MappingState())
        #expect(m.nextSwitch(after: nil)?.switchId == "sw_a1")
        #expect(
            m.nextSwitch(after: SwitchRef(panelId: "panel_a", switchId: "sw_a2"), besides: "sw_a2")?.switchId == "sw_a3"
        )
    }

    @Test func checkedButEmptyCountsAsMapped() {
        let m = Mapping(site: site([p]), state: MappingState(checked: ["sw_a2", "sw_a4", "sw_a5"]))
        #expect(m.nextSwitch(after: nil)?.switchId == "sw_a6")
        #expect(m.mappedCount() == 5)
    }

    @Test func nextSwitchFinishesOnePanelThenOffersTheNext() {
        let second = panel("panel_b", rows: 1, [sw("B1", row: 1)])
        let done = MappingState(checked: ["sw_a2", "sw_a4", "sw_a5", "sw_a6"])
        let m = Mapping(site: site([p, second]), state: done)
        #expect(
            m.nextSwitch(after: SwitchRef(panelId: "panel_a", switchId: "sw_a6"))
                == SwitchRef(panelId: "panel_b", switchId: "sw_b1"))
        let fresh = Mapping(site: site([p, second]), state: MappingState())
        #expect(fresh.nextSwitch(after: SwitchRef(panelId: "panel_b", switchId: "sw_b1"))?.switchId == "sw_b1")
        #expect(fresh.nextSwitch(after: nil)?.switchId == "sw_a2")
    }

    @Test func skippedSwitchesComeBackLast() {
        let many = panel(rows: 1, [sw("A1", row: 1), sw("A2", row: 1), sw("A3", row: 1)])
        let m = Mapping(site: site([many]), state: MappingState())
        #expect(m.nextSwitch(after: nil, besides: "sw_a1")?.switchId == "sw_a2")
        #expect(m.nextSwitch(after: nil, skipping: ["sw_a1"])?.switchId == "sw_a2")
        #expect(m.nextSwitch(after: nil, skipping: ["sw_a2", "sw_a3", "sw_a1"])?.switchId == "sw_a2")
        let last = Mapping(site: site([many]), state: MappingState(checked: ["sw_a1", "sw_a2"]))
        #expect(last.nextSwitch(after: nil, besides: "sw_a3") == nil)
    }

    @Test func spareCountsAsMapped() {
        var spare = sw("A1", row: 1)
        spare.label = "Spare"
        let m = Mapping(site: site([panel(rows: 1, [spare, sw("A2", row: 1)])]), state: MappingState())
        #expect(m.mappedCount() == 1)
        #expect(m.nextSwitch(after: nil)?.switchId == "sw_a2")
        #expect(m.open == [.notChecked(SwitchRef(panelId: "panel_a", switchId: "sw_a2"), code: "A2")])
    }

    @Test func flipOrderPutsHunchFirstThenUnmappedThenMappedThenRCDsAndMain() {
        let m = Mapping(site: site([p]), state: MappingState(checked: ["sw_a4"]))
        let codes = m.flipOrder(hunch: SwitchRef(panelId: "panel_a", switchId: "sw_a6")).compactMap {
            m.site.sw($0)?.code
        }
        #expect(codes == ["A6", "A5", "A3", "A4", "A2", "A1"])
        let noHunch = m.flipOrder().compactMap { m.site.sw($0)?.code }
        #expect(noHunch == ["A5", "A6", "A3", "A4", "A2", "A1"])
    }

    @Test func anotherKindWithANameNeedsNoMapping() {
        var surge = sw("A1", .other, row: 1)
        surge.label = "Surge protection"
        let m = Mapping(site: site([panel(rows: 1, [surge, sw("A2", row: 1)])]), state: MappingState())
        #expect(m.nextSwitch(after: nil)?.switchId == "sw_a2")
        #expect(m.open.count == 1)
    }

    @Test func flipOrderLeavesWideSwitchesForLater() {
        let mixed = panel(
            rows: 1, [sw("A1", row: 1, slots: 4), sw("A2", row: 1, slots: 3), sw("A3", row: 1), sw("A4", row: 1)])
        let m = Mapping(site: site([mixed]), state: MappingState(checked: ["sw_a3"]))
        #expect(m.flipOrder().compactMap { m.site.sw($0)?.code } == ["A4", "A3", "A2", "A1"])
    }

    @Test func findsTheOwnerOfANamedThing() {
        let m = Mapping(site: site([p]), state: MappingState())
        #expect(m.owner(ofThingNamed: " hall LIGHT ")?.0.switchId == "sw_a3")
        #expect(m.owner(ofThingNamed: "Garden light") == nil)
    }

    @Test func openItems() {
        let thing = PendingThing(id: "thing_tv", name: "Socket behind the TV", kind: .socket)
        let m = Mapping(site: site([p]), state: MappingState(checked: ["sw_a4"], pending: [thing]))
        #expect(
            m.open == [
                .notChecked(SwitchRef(panelId: "panel_a", switchId: "sw_a2"), code: "A2"),
                .nothingAttached(SwitchRef(panelId: "panel_a", switchId: "sw_a4"), code: "A4"),
                .notChecked(SwitchRef(panelId: "panel_a", switchId: "sw_a5"), code: "A5"),
                .notChecked(SwitchRef(panelId: "panel_a", switchId: "sw_a6"), code: "A6"),
                .thingWithoutSwitch(thing),
            ])
    }

    @Test func stateRoundTrips() throws {
        let state = MappingState(
            checked: ["sw_a4"], pending: [PendingThing(id: "thing_1", name: "TV", kind: .socket)],
            feedsOthers: ["sw_a2"], last: SwitchRef(panelId: "panel_a", switchId: "sw_a4"))
        let data = try JSONEncoder().encode(state)
        #expect(try JSONDecoder().decode(MappingState.self, from: data) == state)
        let older = Data(#"{"checked":["sw_a4"],"pending":[]}"#.utf8)
        #expect(try JSONDecoder().decode(MappingState.self, from: older) == MappingState(checked: ["sw_a4"]))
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
        let fill = RowFill(
            panel: panel(rows: 3, [sw("A1", .main, row: 1), sw("A2", .rcd, row: 1)]), letter: "A")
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
