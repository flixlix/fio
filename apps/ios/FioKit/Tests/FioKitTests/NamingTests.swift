import Testing

@testable import FioKit

struct NamingTests {
    @Test func aTriedSwitchIsNotCalledUntried() {
        var spareRoom = sw("A1", row: 1)
        spareRoom.label = "Reserva"
        let index = SiteIndex(site([panel(rows: 1, [spareRoom])]))
        #expect(index.turnsOff(spareRoom) == "Nobody has tried it yet")
        #expect(index.turnsOff(spareRoom, tried: true) == "Nobody knows yet")
    }

    private static func with(_ sw: Switch, label: String = "", things: [String] = [], fedBy feeder: String? = nil)
        -> Switch
    {
        var copy = sw
        copy.label = label
        copy.things = things.map { Thing(id: "thing_\($0)", roomId: nil, name: $0, kind: .light) }
        copy.feederId = feeder
        return copy
    }

    private let index = SiteIndex(
        site([
            panel(
                rows: 1,
                [
                    sw("A1", .main, row: 1),
                    with(sw("A2", .rcd, row: 1), fedBy: "sw_a1"),
                    with(sw("A3", row: 1), label: "Lights", things: ["Hall light", "Bell"], fedBy: "sw_a2"),
                    with(sw("A4", row: 1), label: "Oven"),
                    with(sw("A5", row: 1), things: ["Kettle"]),
                    sw("A6", row: 1),
                    with(sw("A7", row: 1), label: Switch.nothingFoundLabel),
                ])
        ]))

    private func each(_ text: (Switch) -> String) -> [String] { index.switches.map(text) }

    @Test func aSwitchGoesByItsLabelThenItsTypeThenWhatIsOnIt() {
        #expect(
            each(index.name) == [
                "Main switch", "RCD", "Lights", "Oven", "Kettle", "No label", Switch.nothingFoundLabel,
            ])
        #expect(each(index.title)[4...5] == ["Switch A5", "Switch A6"])
    }

    @Test func saysWhatEachSwitchTurnsOff() {
        #expect(
            each({ index.turnsOff($0) }) == [
                "Everything on this panel", "", "Hall light and Bell", "Nobody has tried it yet", "Kettle",
                "Nobody knows yet", "Nobody knows yet",
            ])
    }

    @Test func connectedSwitchesGoUpAndDown() {
        #expect(index.connected(to: index.switches[0]) == ["sw_a2", "sw_a3"])
        #expect(index.connected(to: index.switches[1]) == ["sw_a1", "sw_a3"])
        #expect(index.connected(to: index.switches[2]) == ["sw_a1", "sw_a2"])
        #expect(index.connected(to: index.switches[3]).isEmpty)
    }
}
