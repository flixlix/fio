import Foundation
import Testing

@testable import FioKit

struct FeedsTests {
    private static func fed(_ sw: Switch, by feeder: String) -> Switch {
        var copy = sw
        copy.feederId = feeder
        return copy
    }

    let home: Site = {
        var shed = panel(rows: 1, [sw("B1", .other, row: 1)])
        shed.id = "panel_shed"
        shed.name = "Shed"
        let main = panel(
            rows: 1,
            [
                sw("A1", .main, row: 1), fed(sw("A2", row: 1), by: "sw_a1"), fed(sw("A3", row: 1), by: "sw_a2"),
                fed(sw("A4", row: 1), by: "sw_a2"),
            ])
        return site([main, shed])
    }()

    private func codes(_ switches: [Switch]) -> [String] { switches.map(\.code) }

    private func at(_ code: String, in index: SiteIndex) -> Switch { index.sw(key: code)! }

    private func links(_ ops: [SiteOp]) throws -> [String: String] { try home.applying(ops).feederIDs }

    @Test func anySwitchFeedsAnyOther() throws {
        let links = try links(home.opsToFeed(from: "sw_a3", ["sw_b1"]))
        #expect(links == ["sw_a2": "sw_a1", "sw_a3": "sw_a2", "sw_a4": "sw_a2", "sw_b1": "sw_a3"])
    }

    @Test func aFeederMovesUpWhenItWasFedByWhatItNowFeeds() throws {
        #expect(
            try links(home.opsToFeed(from: "sw_a3", ["sw_a2"]))
                == ["sw_a3": "sw_a1", "sw_a2": "sw_a3", "sw_a4": "sw_a2"])
        #expect(
            try links(home.opsToFeed(from: "sw_a3", ["sw_a1", "sw_a2"]))
                == ["sw_a1": "sw_a3", "sw_a2": "sw_a3", "sw_a4": "sw_a2"])
    }

    @Test func circlesAreRefused() {
        #expect(throws: OpError.self) {
            try home.applying([.rcdAssign(panelId: home.panels[0].id, feederId: "sw_a3", switchIds: ["sw_a1"])])
        }
    }

    @Test func settingWhatItFeedsAddsAndRemoves() throws {
        #expect(
            try links(home.opsToSetFed(by: "sw_a2", ["sw_a4", "sw_b1"]))
                == ["sw_a2": "sw_a1", "sw_a4": "sw_a2", "sw_b1": "sw_a2"])
        #expect(home.opsToSetFed(by: "sw_a2", ["sw_a3", "sw_a4"]).isEmpty)
    }

    @Test func powerIsFollowedUpToTheMainSwitch() throws {
        let index = SiteIndex(home)
        #expect(codes(index.powerPath(of: at("a3", in: index))) == ["A2", "A1"])
        #expect(index.powerPath(of: at("a1", in: index)).isEmpty)
        let loose = SiteIndex(try home.applying(home.opsToFeed(from: nil, ["sw_a3"])))
        #expect(codes(loose.powerPath(of: at("a3", in: loose))) == ["A1"])
    }

    @Test func theNearestSharedFeederIsFound() {
        let index = SiteIndex(home)
        let a3 = at("a3", in: index)
        #expect(index.sharedFeeder(of: [a3, at("a4", in: index)])?.code == "A2")
        #expect(index.sharedFeeder(of: [a3, at("a2", in: index)])?.code == "A1")
        #expect(index.sharedFeeder(of: [a3, at("b1", in: index)]) == nil)
        #expect(index.sharedFeeder(of: [a3]) == nil)
    }

    @Test func aSwitchThatFeedsOthersIsNotAskedAbout() {
        let mapping = Mapping(site: home, state: MappingState())
        #expect(codes(mapping.switches.filter { !mapping.isMapped($0) }) == ["A3", "A4", "B1"])
        #expect(mapping.flipOrder().map(\.switchId) == ["sw_a3", "sw_a4", "sw_b1", "sw_a2", "sw_a1"])
    }

    @Test func aStoredCircleDoesNotLoop() {
        var site = home
        site.panels[0].switches[1].feederId = "sw_a3"
        let index = SiteIndex(site)
        #expect(index.feeder(of: at("a3", in: index)) == nil)
        #expect(codes(index.powerPath(of: at("a3", in: index))) == ["A1"])
    }

    @Test func theWayToAnotherPanelNamesIt() {
        let index = SiteIndex(home)
        #expect(index.way(from: at("a1", in: index), to: at("b1", in: index)) == "Shed, far left")
        #expect(index.feeds(at("a2", in: index)) == "Feeds A3 and A4")
    }
}
