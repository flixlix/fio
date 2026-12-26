import Foundation
import Testing

@testable import FioKit

struct SeedDataTests {
    let index = SiteIndex(SeedData.home)

    @Test func matchesTheSharedSeed() {
        #expect(SeedData.home.name == "Lindenweg 12")
        #expect(SeedData.home.floors.flatMap(\.rooms).count == 14)
        #expect(index.switches.filter { $0.type == .rcd }.count == 2)
        #expect(index.switches.filter(index.mapsThings).count == 19)
        #expect(index.switches.count == 23)
    }

    @Test func everyFeederResolves() {
        for sw in index.switches {
            if sw.feederId != nil {
                #expect(index.feeder(of: sw) != nil, "\(sw.code) has a bad feeder")
            }
        }
    }

    @Test func everyRoomReferenceResolves() {
        for sw in index.switches {
            for thing in sw.things {
                #expect(index.room(id: thing.roomId) != nil, "\(thing.name) has a bad roomId")
            }
        }
    }

    @Test func idsAreUniqueAcrossTheSite() {
        let site = SeedData.home
        let groups: [[String]] = [
            site.floors.map(\.id),
            site.floors.flatMap { $0.rooms.map(\.id) },
            site.panels.map(\.id),
            index.switches.map(\.id),
            index.switches.flatMap { $0.things.map(\.id) },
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
             "panels":[{"id":"panel_a","name":"Main panel","roomId":null,"rowCount":1,"slotsPerRow":12,"switches":[
               {"id":"sw_a","code":"FI1","type":"rcd","rating":"40 A 30 mA","label":"","row":1,"slots":2,"rcdId":null,"things":[]},
               {"id":"sw_b","code":"F1","type":"breaker","rating":"B16","label":"Kitchen","row":1,"slots":1,"rcdId":"sw_a",
                "things":[{"id":"thing_a","roomId":"room_k","name":"Sockets","kind":"socket"}]}]}]}
            """
        let index = SiteIndex(try SiteFile.import(Data(json.utf8)))
        #expect(index.feeder(of: index.sw(id: "sw_b")!)?.code == "FI1")
        #expect(index.contents(ofRoom: "room_k")?.breakers.map(\.sw.code) == ["F1"])
    }

    @Test func versionDefaultsToZeroAndRoundTrips() throws {
        let json =
            #"{"schemaVersion":1,"id":"s","name":"Home","updatedAt":"2026-12-01T09:00:00.000Z","floors":[],"panels":[]}"#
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
        #expect(layout.rows[0].switches.map(\.sw.code) == ["Q1", "SPD", "FI1", "F1", "F2", "F3", "F4"])
        #expect(layout.rows[0].switches.map(\.slot) == [1, 4, 5, 7, 8, 9, 12])
        #expect(layout.rows.allSatisfy { !$0.overflow })
        #expect(layout.columns == 12)
        #expect(!layout.rows[1].overflow)
    }

    @Test func emptyRowsStillAppear() {
        var panel = SeedData.gardenHouse.panels[0]
        panel.rowCount = 2
        #expect(PanelLayout(panel).rows.map(\.switches.count) == [3, 0])
    }

    @Test func locationSaysWhereInWords() {
        #expect(index.location(of: index.sw(key: "f1")!) == "Top row, 4th from the left")
    }

    @Test func switchFeedsOthers() {
        let codes = index.switches(fedBy: index.sw(key: "fi1")!).map(\.code)
        #expect(codes == ["F1", "F2", "F3", "F4", "F5", "F6", "F7"])
        #expect(index.feeder(of: index.sw(key: "f16")!) == nil)
    }

    @Test func roomContentsGroupByBreaker() {
        let kitchen = index.contents(ofRoom: "room_kitchen")!
        #expect(kitchen.room.name == "Kitchen")
        #expect(kitchen.floor?.name == "Ground floor")
        #expect(kitchen.breakers.map(\.sw.code) == ["F1", "F2", "F3", "F4", "F5"])
        #expect(index.contents(ofRoom: "room_nowhere") == nil)
    }

    @Test func switchesResolveFromKeys() {
        #expect(index.sw(key: "F4")?.label == "Oven")
        #expect(index.sw(key: "x9") == nil)
    }
}

struct MultiPanelTests {
    let index: SiteIndex = {
        var site = SeedData.gardenHouse
        var second = site.panels[0]
        second.id = "panel_attic"
        second.name = "Attic panel"
        second.switches = [
            Switch(
                id: "sw_attic_f1", code: "F1", type: .breaker, rating: "B16", label: "Attic", row: 1, slots: 1,
                feederId: "sw_gh_fi1", things: [])
        ]
        site.panels.append(second)
        return SiteIndex(site)
    }()

    @Test func duplicateCodesGetIDKeys() {
        let attic = index.sw(id: "sw_attic_f1")!
        #expect(index.key(for: attic) == "s-sw-attic-f1")
        #expect(index.sw(key: "s-sw-attic-f1") == attic)
        #expect(index.sw(key: "fi1")?.id == "sw_gh_fi1")
        #expect(index.sw(key: "f1") == nil)
    }

    @Test func locationNamesThePanel() {
        #expect(index.location(of: index.sw(id: "sw_attic_f1")!) == "Attic panel, far left")
    }

    @Test func aSwitchFeedsAcrossPanels() {
        #expect(index.feeder(of: index.sw(id: "sw_attic_f1")!)?.id == "sw_gh_fi1")
        #expect(index.switches(fedBy: index.sw(id: "sw_gh_fi1")!).map(\.id) == ["sw_gh_f1", "sw_gh_f2", "sw_attic_f1"])
    }
}
