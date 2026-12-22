import Testing

@testable import FioKit

struct OneThingTests {
    private let heater = Thing(id: "thing_h", roomId: nil, name: "Water heater", kind: .appliance)

    @Test func theThingSitsOnTheCountedSwitch() {
        let panel = Panel.upTo(OneThingPlace(rowCount: 3, row: 2, nth: 4), with: heater)
        let found = panel.switches.first { !$0.things.isEmpty }
        #expect(found?.code == "A4")
        #expect(found?.row == 2)
        #expect(found.map { Position.describe($0, in: panel) } == "Middle row, the 4th switch from the left.")
    }

    @Test func theFirstSwitchIsNotCalledTheOnlyOne() {
        let panel = Panel.upTo(OneThingPlace(), with: heater)
        #expect(Position.words(panel.switches[0], in: panel) == "far left")
    }

    @Test func aFarRightSwitchIsStillCountedFromTheLeft() {
        let panel = Panel.upTo(OneThingPlace(nth: 12), with: heater)
        #expect(panel.slotsPerRow == 13)
        #expect(Position.words(panel.switches[11], in: panel) == "12th from the left")
    }
}
