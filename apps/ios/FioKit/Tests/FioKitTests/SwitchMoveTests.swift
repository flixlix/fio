import Testing

@testable import FioKit

struct SwitchMoveTests {
    private func home() throws -> Site {
        var oven = sw("A2", row: 1, slots: 2, things: [thing("Oven", .appliance)])
        oven.gap = 1
        let start = site([
            panel(rows: 3, width: 6, [sw("A1", row: 1), oven, sw("A3", row: 1), sw("A4", row: 2), sw("A5", row: 2)])
        ])
        return try start.applying(start.opsToFeed(from: "sw_a1", ["sw_a2", "sw_a4"]))
    }

    private func places(_ panel: Panel) -> [String] {
        PanelLayout(panel).rows.flatMap(\.switches).map { "\($0.sw.code) \($0.sw.row).\($0.slot)" }
    }

    private func saved(_ move: SwitchMove, _ home: Site) throws -> Panel {
        let panel = try home.applying(move.ops).panels[0]
        #expect(panel == move.preview)
        return panel
    }

    @Test func anEmptySlotTakesItAndNothingElseMoves() throws {
        let home = try home()
        var move = SwitchMove(home.panels[0].switches[1], in: home.panels[0])
        #expect(places(move.preview) == ["A1 1.1", "A2 1.3", "A3 1.5", "A4 2.1", "A5 2.2"])
        move.put(row: 2, slot: 4)
        let after = try saved(move, home)
        #expect(places(after) == ["A1 1.1", "A3 1.5", "A4 2.1", "A5 2.2", "A2 2.4"])
        #expect(after.switches[4].things.map(\.name) == ["Oven"])
        #expect(after.switches[4].feederId == "sw_a1")
    }

    @Test func aWideSwitchSlidesBackToFitAndNeedsRoom() throws {
        let top = try home().panels[0]
        var move = SwitchMove(top.switches[1], in: top)
        move.put(row: 3, slot: 6)
        #expect(places(move.preview).last == "A2 3.5")
        let narrow = SwitchMove(top.switches[0], in: top)
        #expect(narrow.canPut(row: 1, slot: 2))
        #expect(!narrow.canPut(row: 1, slot: 1))
        #expect(!narrow.canPut(row: 1, slot: 3))
        #expect(!narrow.canPut(row: 1, slot: 7))
        let wide = SwitchMove(
            sw("A9", row: 3, slots: 2), in: panel(rows: 3, width: 6, top.switches + [sw("A9", row: 3, slots: 2)]))
        #expect(!wide.canPut(row: 1, slot: 2))
    }

    @Test func itsOwnPlaceCountsAsEmpty() throws {
        let home = try home()
        var move = SwitchMove(home.panels[0].switches[1], in: home.panels[0])
        move.put(row: 1, slot: 2)
        #expect(places(try saved(move, home)).prefix(3) == ["A1 1.1", "A2 1.2", "A3 1.5"])
    }

    @Test func twoSwitchesTradePlaces() throws {
        let home = try home()
        let top = home.panels[0]
        var move = SwitchMove(top.switches[0], in: top)
        move.trade(with: top.switches[4])
        #expect(places(try saved(move, home)) == ["A5 1.1", "A2 1.3", "A3 1.5", "A4 2.1", "A1 2.2"])
        move.undo()
        #expect(move.ops.isEmpty)
        #expect(!move.canUndo)
    }

    @Test func tradingWithAWiderOneInTheRowKeepsTheRowAsLong() throws {
        let home = try home()
        let top = home.panels[0]
        var move = SwitchMove(top.switches[0], in: top)
        move.trade(with: top.switches[1])
        #expect(places(try saved(move, home)).prefix(3) == ["A2 1.1", "A1 1.4", "A3 1.5"])
    }

    @Test func aNarrowerOneLeavesTheRestOfTheRowInPlace() throws {
        let home = try home()
        let top = home.panels[0]
        var move = SwitchMove(top.switches[1], in: top)
        move.trade(with: top.switches[3])
        #expect(places(try saved(move, home)) == ["A1 1.1", "A4 1.3", "A3 1.5", "A2 2.1", "A5 2.3"])
    }

    @Test func aWiderOneUsesTheNextEmptySlots() throws {
        var last = sw("A4", row: 1)
        last.gap = 2
        let home = site([
            panel(
                rows: 2, width: 6,
                [sw("A1", row: 1), sw("A2", row: 1), sw("A3", row: 1), last, sw("A5", row: 2, slots: 3)])
        ])
        let top = home.panels[0]
        var move = SwitchMove(top.switches[4], in: top)
        move.trade(with: top.switches[0])
        #expect(places(try saved(move, home)) == ["A5 1.1", "A2 1.4", "A3 1.5", "A4 1.6", "A1 2.1"])
    }

    @Test func aWiderOneAtTheEndUsesTheEmptySlotsBeforeIt() throws {
        var last = sw("A2", row: 1)
        last.gap = 4
        let home = site([panel(rows: 2, width: 6, [sw("A1", row: 1), last, sw("A3", row: 2, slots: 3)])])
        let top = home.panels[0]
        var move = SwitchMove(top.switches[1], in: top)
        move.trade(with: top.switches[2])
        #expect(places(try saved(move, home)) == ["A1 1.1", "A3 1.4", "A2 2.1"])
    }

    @Test func aFullRowTakesNoWiderSwitch() {
        let top = panel(
            rows: 2, width: 3,
            [
                sw("A1", row: 1), sw("A2", row: 1), sw("A3", row: 1), sw("A4", row: 2, slots: 2), sw("A5", row: 2),
            ])
        #expect(!SwitchMove(top.switches[3], in: top).canTrade(with: top.switches[0]))
        #expect(!SwitchMove(top.switches[0], in: top).canTrade(with: top.switches[3]))
        #expect(SwitchMove(top.switches[4], in: top).canTrade(with: top.switches[0]))
        #expect(!SwitchMove(top.switches[4], in: top).canTrade(with: top.switches[4]))
    }

    @Test func deletingAPanelFreesWhatItFed() throws {
        let home = site([panel(rows: 1, [sw("A1", row: 1)]), panel("panel_b", rows: 1, [sw("B1", row: 1)])])
        let fed = try home.applying(home.opsToFeed(from: "sw_a1", ["sw_b1"]))
        #expect(SiteIndex(fed).switches(fedFrom: fed.panels[0]).map(\.code) == ["B1"])
        let after = try fed.applying([.panelRemove(panelId: "panel_a")])
        #expect(after.panels.map(\.id) == ["panel_b"])
        #expect(after.feederIDs.isEmpty)
    }
}
