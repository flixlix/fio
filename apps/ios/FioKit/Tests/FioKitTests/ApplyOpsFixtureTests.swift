import Foundation
import Testing

@testable import FioKit

private struct FixtureKey: CodingKey {
    var stringValue: String
    var intValue: Int? { nil }
    init(_ string: String) { stringValue = string }
    init?(stringValue: String) { self.stringValue = stringValue }
    init?(intValue: Int) { nil }
}

extension KeyedDecodingContainer where K == FixtureKey {
    fileprivate func value<T: Decodable>(_ key: String) throws -> T {
        try decode(T.self, forKey: FixtureKey(key))
    }

    fileprivate func optional<T: Decodable>(_ key: String) throws -> T? {
        try decodeIfPresent(T.self, forKey: FixtureKey(key))
    }

    fileprivate func nullable<T: Decodable>(_ key: String) throws -> T?? {
        guard contains(FixtureKey(key)) else { return .none }
        return .some(try decodeNil(forKey: FixtureKey(key)) ? nil : value(key))
    }
}

private struct FixtureOp: Decodable {
    static let supported: Set<String> = [
        "site.rename", "electrician.set", "floor.add", "floor.rename", "room.add", "room.remove",
        "panel.add", "panel.update", "panel.remove", "switch.add", "switch.update", "switch.remove", "switch.move",
        "rcd.assign", "thing.add", "thing.update", "thing.remove", "thing.move",
    ]

    static let notPorted: Set<String> = [
        "floor.move", "floor.remove", "room.rename", "room.move",
    ]

    let type: String
    let op: SiteOp?

    init(from decoder: any Decoder) throws {
        let c = try decoder.container(keyedBy: FixtureKey.self)
        type = try c.value("type")
        op = try Self.decode(type, c)
    }

    private static func decode(_ type: String, _ c: KeyedDecodingContainer<FixtureKey>) throws -> SiteOp? {
        switch type {
        case "site.rename": .siteRename(name: try c.value("name"))
        case "electrician.set": .electricianSet(phone: try c.value("phone"))
        case "floor.add": .floorAdd(floor: try c.value("floor"), index: try c.optional("index"))
        case "floor.rename": .floorRename(floorId: try c.value("floorId"), name: try c.value("name"))
        case "room.add":
            .roomAdd(floorId: try c.value("floorId"), room: try c.value("room"), index: try c.optional("index"))
        case "room.remove": .roomRemove(roomId: try c.value("roomId"))
        case "panel.add": .panelAdd(panel: try c.value("panel"), index: try c.optional("index"))
        case "panel.update": .panelUpdate(panelId: try c.value("panelId"), patch: try panelPatch(c))
        case "panel.remove": .panelRemove(panelId: try c.value("panelId"))
        case "switch.add":
            .switchAdd(
                panelId: try c.value("panelId"), switches: try c.value("switches"), afterId: try c.optional("afterId"))
        case "switch.update":
            try switchPatch(c).map {
                .switchUpdate(panelId: try c.value("panelId"), switchId: try c.value("switchId"), patch: $0)
            }
        case "switch.remove": .switchRemove(panelId: try c.value("panelId"), switchIds: try c.value("switchIds"))
        case "switch.move":
            .switchMove(
                panelId: try c.value("panelId"), switchId: try c.value("switchId"), row: try c.value("row"),
                index: try c.value("index"))
        case "rcd.assign":
            .rcdAssign(
                panelId: try c.value("panelId"), feederId: try c.optional("rcdId"), switchIds: try c.value("switchIds"))
        case "thing.add":
            .thingAdd(panelId: try c.value("panelId"), switchId: try c.value("switchId"), things: try c.value("things"))
        case "thing.update":
            .thingUpdate(
                panelId: try c.value("panelId"), switchId: try c.value("switchId"), thingId: try c.value("thingId"),
                patch: try thingPatch(c))
        case "thing.remove":
            .thingRemove(
                panelId: try c.value("panelId"), switchId: try c.value("switchId"), thingId: try c.value("thingId"))
        case "thing.move":
            .thingMove(
                panelId: try c.value("panelId"), thingId: try c.value("thingId"), toSwitchId: try c.value("toSwitchId"),
                index: try c.value("index"))
        default: nil
        }
    }

    private static func panelPatch(_ c: KeyedDecodingContainer<FixtureKey>) throws -> PanelPatch {
        let p = try c.nestedContainer(keyedBy: FixtureKey.self, forKey: FixtureKey("patch"))
        return PanelPatch(
            name: try p.optional("name"), roomId: try p.nullable("roomId"), rowCount: try p.optional("rowCount"),
            slotsPerRow: try p.optional("slotsPerRow"), slotWidthMm: try p.nullable("slotWidthMm"))
    }

    private static func switchPatch(_ c: KeyedDecodingContainer<FixtureKey>) throws -> SwitchPatch? {
        let p = try c.nestedContainer(keyedBy: FixtureKey.self, forKey: FixtureKey("patch"))
        guard !p.contains(FixtureKey("rcdId")) else { return nil }
        return SwitchPatch(
            code: try p.optional("code"), type: try p.optional("type"), rating: try p.optional("rating"),
            label: try p.optional("label"), slots: try p.optional("slots"),
            gap: try p.optional("gap"))
    }

    private static func thingPatch(_ c: KeyedDecodingContainer<FixtureKey>) throws -> ThingPatch {
        let p = try c.nestedContainer(keyedBy: FixtureKey.self, forKey: FixtureKey("patch"))
        return ThingPatch(name: try p.optional("name"), kind: try p.optional("kind"), roomId: try p.nullable("roomId"))
    }
}

private struct Expected: Decodable {
    let site: Site?
    let error: String?
}

private struct FixtureCase: Decodable {
    let name: String
    let ops: [FixtureOp]
    let expected: Expected

    var siteOps: [SiteOp]? {
        let mapped = ops.compactMap(\.op)
        return mapped.count == ops.count ? mapped : nil
    }
}

private struct Fixture: Decodable {
    let base: Site
    let cases: [FixtureCase]

    static func load() throws -> Fixture {
        let root = URL(fileURLWithPath: #filePath)
            .deletingLastPathComponent()
            .deletingLastPathComponent()
            .deletingLastPathComponent()
            .deletingLastPathComponent()
            .deletingLastPathComponent()
            .deletingLastPathComponent()
        let file = root.appendingPathComponent("packages/core/fixtures/apply-ops.json")
        return try JSONDecoder().decode(Fixture.self, from: Data(contentsOf: file))
    }
}

struct ApplyOpsFixtureTests {
    private let fixture: Fixture

    init() throws {
        fixture = try Fixture.load()
    }

    @Test func everyOpTypeIsPortedOrListedAsNotPorted() {
        let types = Set(fixture.cases.flatMap { $0.ops.map(\.type) })
        #expect(types == FixtureOp.supported.union(FixtureOp.notPorted))
        #expect(FixtureOp.supported.isDisjoint(with: FixtureOp.notPorted))
    }

    @Test func portedOpsMatchTheWebResults() throws {
        let ported = fixture.cases.filter { $0.siteOps != nil && $0.expected.site != nil }
        #expect(ported.count >= FixtureOp.supported.count)
        for item in ported {
            let result = try fixture.base.applying(item.siteOps ?? [])
            #expect(result == item.expected.site, "\(item.name)")
        }
    }

    @Test func portedOpsFailWhereTheWebFails() {
        let failing = fixture.cases.filter { $0.siteOps != nil && $0.expected.error != nil }
        #expect(!failing.isEmpty)
        for item in failing {
            #expect(throws: (any Error).self, "\(item.name)") {
                try fixture.base.applying(item.siteOps ?? [])
            }
        }
    }
}
