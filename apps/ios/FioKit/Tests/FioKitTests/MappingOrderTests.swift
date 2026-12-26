import Testing

@testable import FioKit

struct MappingOrderTests {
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

    @Test func skippedSwitchesComeBackLast() {
        let many = panel(rows: 1, [sw("A1", row: 1), sw("A2", row: 1), sw("A3", row: 1)])
        let m = Mapping(site: site([many]), state: MappingState())
        #expect(m.nextSwitch(after: nil, besides: "sw_a1")?.switchId == "sw_a2")
        #expect(m.nextSwitch(after: nil, skipping: ["sw_a1"])?.switchId == "sw_a2")
        #expect(m.nextSwitch(after: nil, skipping: ["sw_a2", "sw_a3", "sw_a1"])?.switchId == "sw_a2")
        let last = Mapping(site: site([many]), state: MappingState(checked: ["sw_a1", "sw_a2"]))
        #expect(last.nextSwitch(after: nil, besides: "sw_a3") == nil)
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
}
