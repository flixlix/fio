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
        "site.rename", "floor.add", "floor.rename", "room.add", "room.remove",
        "panel.add", "panel.update", "module.add", "module.update", "module.remove",
        "point.add", "point.update", "point.remove", "point.move",
    ]

    static let notPorted: Set<String> = [
        "floor.move", "floor.remove", "room.rename", "room.move", "panel.remove",
        "module.move", "rcd.assign", "cabinet.add", "cabinet.update", "cabinet.remove",
        "port.set", "port.clear",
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
        case "floor.add": .floorAdd(floor: try c.value("floor"), index: try c.optional("index"))
        case "floor.rename": .floorRename(floorId: try c.value("floorId"), name: try c.value("name"))
        case "room.add":
            .roomAdd(floorId: try c.value("floorId"), room: try c.value("room"), index: try c.optional("index"))
        case "room.remove": .roomRemove(roomId: try c.value("roomId"))
        case "panel.add": .panelAdd(panel: try c.value("panel"), index: try c.optional("index"))
        case "panel.update": .panelUpdate(panelId: try c.value("panelId"), patch: try panelPatch(c))
        case "module.add":
            .moduleAdd(
                panelId: try c.value("panelId"), modules: try c.value("modules"), afterId: try c.optional("afterId"))
        case "module.update":
            .moduleUpdate(panelId: try c.value("panelId"), moduleId: try c.value("moduleId"), patch: try modulePatch(c))
        case "module.remove": .moduleRemove(panelId: try c.value("panelId"), moduleIds: try c.value("moduleIds"))
        case "point.add":
            .pointAdd(panelId: try c.value("panelId"), moduleId: try c.value("moduleId"), points: try c.value("points"))
        case "point.update":
            .pointUpdate(
                panelId: try c.value("panelId"), moduleId: try c.value("moduleId"), pointId: try c.value("pointId"),
                patch: try pointPatch(c))
        case "point.remove":
            .pointRemove(
                panelId: try c.value("panelId"), moduleId: try c.value("moduleId"), pointId: try c.value("pointId"))
        case "point.move":
            .pointMove(
                panelId: try c.value("panelId"), pointId: try c.value("pointId"), toModuleId: try c.value("toModuleId"),
                index: try c.value("index"))
        default: nil
        }
    }

    private static func panelPatch(_ c: KeyedDecodingContainer<FixtureKey>) throws -> PanelPatch {
        let p = try c.nestedContainer(keyedBy: FixtureKey.self, forKey: FixtureKey("patch"))
        return PanelPatch(
            name: try p.optional("name"), roomId: try p.nullable("roomId"), rowCount: try p.optional("rowCount"),
            unitsPerRow: try p.optional("unitsPerRow"))
    }

    private static func modulePatch(_ c: KeyedDecodingContainer<FixtureKey>) throws -> ModulePatch {
        let p = try c.nestedContainer(keyedBy: FixtureKey.self, forKey: FixtureKey("patch"))
        return ModulePatch(
            code: try p.optional("code"), type: try p.optional("type"), rating: try p.optional("rating"),
            label: try p.optional("label"), units: try p.optional("units"))
    }

    private static func pointPatch(_ c: KeyedDecodingContainer<FixtureKey>) throws -> PointPatch {
        let p = try c.nestedContainer(keyedBy: FixtureKey.self, forKey: FixtureKey("patch"))
        return PointPatch(name: try p.optional("name"), kind: try p.optional("kind"), roomId: try p.nullable("roomId"))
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
