import Foundation
import Testing

@testable import FioKit

struct SeedDataTests {
    let index = SiteIndex(SeedData.home)

    @Test func matchesTheSharedSeed() {
        #expect(SeedData.home.name == "Lindenweg 12")
        #expect(SeedData.home.floors.flatMap(\.rooms).count == 14)
        #expect(index.rcds.count == 2)
        #expect(index.breakers.count == 19)
        #expect(index.modules.count == 23)
        #expect(SeedData.home.cabinets.first?.ports.count == 14)
        #expect(SeedData.home.cabinets.first?.portCount == 24)
    }

    @Test func everyRCDReferenceResolves() {
        for module in index.modules {
            if module.rcdId != nil {
                #expect(index.rcd(protecting: module) != nil, "\(module.code) has a bad rcdId")
            }
        }
    }

    @Test func everyRoomReferenceResolves() {
        for module in index.modules {
            for point in module.points {
                #expect(index.room(id: point.roomId) != nil, "\(point.name) has a bad roomId")
            }
        }
        for item in index.allPorts {
            #expect(index.room(id: item.port.roomId) != nil, "Port \(item.port.n) has a bad roomId")
        }
    }

    @Test func idsAreUniqueAcrossTheSite() {
        let site = SeedData.home
        let groups: [[String]] = [
            site.floors.map(\.id),
            site.floors.flatMap { $0.rooms.map(\.id) },
            site.panels.map(\.id),
            index.modules.map(\.id),
            index.modules.flatMap { $0.points.map(\.id) },
            site.cabinets.map(\.id),
        ]
        let ids = groups.flatMap { $0 }
        #expect(Set(ids).count == ids.count)
    }
}

struct SiteFileTests {
    @Test func roundTripsThroughTheExportFormat() throws {
        let data = try SiteFile.export(SeedData.home)
        let text = String(decoding: data, as: UTF8.self)
        #expect(text.contains("\"format\" : \"fio.site\""))
        #expect(text.contains("\"rcdId\" : null"))
        #expect(try SiteFile.import(data) == SeedData.home)
    }

    @Test func readsABareSiteFromTheWebApp() throws {
        let json = """
            {"schemaVersion":1,"id":"site_x","name":"Home","updatedAt":"2026-12-01T09:00:00.000Z",
             "floors":[{"id":"floor_a","name":"Ground floor","rooms":[{"id":"room_k","name":"Kitchen"}]}],
             "panels":[{"id":"panel_a","name":"Main panel","roomId":null,"rowCount":1,"unitsPerRow":12,"modules":[
               {"id":"mod_a","code":"FI1","type":"rcd","rating":"40 A 30 mA","label":"","row":1,"units":2,"rcdId":null,"points":[]},
               {"id":"mod_b","code":"F1","type":"breaker","rating":"B16","label":"Kitchen","row":1,"units":1,"rcdId":"mod_a",
                "points":[{"id":"pt_a","roomId":"room_k","name":"Sockets","kind":"socket"}]}]}],
             "cabinets":[{"id":"cab_a","name":"Cabinet","roomId":null,"portCount":8,"ports":[{"n":3,"roomId":"room_k","jack":"Counter","device":"","poe":false}]}]}
            """
        let index = SiteIndex(try SiteFile.import(Data(json.utf8)))
        #expect(index.rcd(protecting: index.module(id: "mod_b")!)?.code == "FI1")
        #expect(index.port(cabinetID: "cab_a", n: 3)?.jack == "Counter")
        #expect(index.contents(ofRoom: "room_k")?.circuits.map(\.module.code) == ["F1"])
    }

    @Test func versionDefaultsToZeroAndRoundTrips() throws {
        let json =
            #"{"schemaVersion":1,"id":"s","name":"Home","updatedAt":"2026-12-01T09:00:00.000Z","floors":[],"panels":[],"cabinets":[]}"#
        #expect(try SiteFile.import(Data(json.utf8)).version == 0)
        var site = SeedData.gardenHouse
        site.version = 7
        let text = String(decoding: try SiteFile.export(site), as: UTF8.self)
        #expect(text.contains("\"version\" : 7"))
        #expect(try SiteFile.import(Data(text.utf8)).version == 7)
    }

    @Test func rejectsOtherFiles() {
        #expect(throws: SiteFile.ImportError.notJSON) { try SiteFile.import(Data("nope".utf8)) }
        #expect(throws: SiteFile.ImportError.notAFioSite) { try SiteFile.import(Data("{\"hello\":1}".utf8)) }
        var site = SeedData.gardenHouse
        site.schemaVersion = 2
        #expect(throws: SiteFile.ImportError.unsupportedVersion(2)) {
            try SiteFile.import(try JSONEncoder().encode(site))
        }
    }
}

struct SiteIndexTests {
    let index = SiteIndex(SeedData.home)

    @Test func layoutFollowsArrayOrder() {
        let layout = index.layouts[0]
        #expect(layout.rows.map(\.number) == [1, 2, 3])
        #expect(layout.rows[0].modules.map(\.module.code) == ["Q1", "SPD", "FI1", "F1", "F2", "F3", "F4"])
        #expect(layout.rows[0].modules.map(\.slot) == [1, 4, 5, 7, 8, 9, 12])
        #expect(layout.rows.allSatisfy { !$0.overflow })
        #expect(layout.columns == 12)
        #expect(!layout.rows[1].overflow)
    }

    @Test func emptyRowsStillAppear() {
        var panel = SeedData.gardenHouse.panels[0]
        panel.rowCount = 2
        #expect(PanelLayout(panel).rows.map(\.modules.count) == [3, 0])
    }

    @Test func locationSaysWhereInWords() {
        #expect(index.location(of: index.module(key: "f1")!) == "Top row, 4th from the left")
    }

    @Test func rcdProtectsItsBreakers() {
        let codes = index.breakers(protectedBy: index.module(key: "fi1")!).map(\.code)
        #expect(codes == ["F1", "F2", "F3", "F4", "F5", "F6", "F7"])
        #expect(index.rcd(protecting: index.module(key: "f16")!) == nil)
    }

    @Test func roomContentsGroupByBreakerAndPorts() {
        let kitchen = index.contents(ofRoom: "room_kitchen")!
        #expect(kitchen.room.name == "Kitchen")
        #expect(kitchen.floor?.name == "Ground floor")
        #expect(kitchen.circuits.map(\.module.code) == ["F1", "F2", "F3", "F4", "F5"])
        #expect(kitchen.ports.map(\.port.n) == [10])
        #expect(index.contents(ofRoom: "room_nowhere") == nil)
    }

    @Test func targetsResolveFromKeys() {
        guard case .module(let module) = index.target(forKey: "F4") else {
            Issue.record("F4 not found")
            return
        }
        #expect(module.label == "Oven")
        guard case .port("cab_main", 9, let port) = index.target(forKey: "p9") else {
            Issue.record("p9 not found")
            return
        }
        #expect(port?.poe == true)
        guard case .port("cab_main", 20, nil) = index.target(forKey: "p20") else {
            Issue.record("spare port not found")
            return
        }
        #expect(index.target(forKey: "p25") == nil)
        #expect(index.target(forKey: "x9") == nil)
    }
}

struct MultiPanelTests {
    let index: SiteIndex = {
        var site = SeedData.gardenHouse
        var second = site.panels[0]
        second.id = "panel_attic"
        second.name = "Attic panel"
        second.modules = [
            Module(
                id: "mod_attic_f1", code: "F1", type: .breaker, rating: "B16", label: "Attic", row: 1, units: 1,
                rcdId: "mod_gh_fi1", points: [])
        ]
        site.panels.append(second)
        site.cabinets.append(
            Cabinet(
                id: "cab_attic", name: "Attic switch", roomId: nil, portCount: 8,
                ports: [
                    Port(n: 2, roomId: "room_gh_storage", jack: "Wall", device: "Camera", poe: true)
                ]))
        return SiteIndex(site)
    }()

    @Test func duplicateCodesGetIDKeys() {
        let attic = index.module(id: "mod_attic_f1")!
        #expect(index.key(for: attic) == "m-mod-attic-f1")
        #expect(index.module(key: "m-mod-attic-f1") == attic)
        #expect(index.module(key: "fi1")?.id == "mod_gh_fi1")
        #expect(index.module(key: "f1") == nil)
    }

    @Test func locationNamesThePanel() {
        #expect(index.location(of: index.module(id: "mod_attic_f1")!) == "Attic panel, the only switch")
    }

    @Test func rcdMustBeInTheSamePanel() {
        #expect(index.rcd(protecting: index.module(id: "mod_attic_f1")!) == nil)
        #expect(index.breakers(protectedBy: index.module(id: "mod_gh_fi1")!).map(\.id) == ["mod_gh_f1", "mod_gh_f2"])
    }

    @Test func secondCabinetPortsHaveTheirOwnKeys() {
        #expect(index.key(forPort: 2, cabinetID: "cab_attic") == "cab-attic-p2")
        #expect(index.key(forPort: 1, cabinetID: "cab_garden") == "p1")
        guard case .port("cab_attic", 2, let port) = index.target(forKey: "cab-attic-p2") else {
            Issue.record("attic port not found")
            return
        }
        #expect(port?.device == "Camera")
        #expect(index.search("camera").map(\.feed) == [.port(cabinetID: "cab_attic", n: 2)])
    }
}
