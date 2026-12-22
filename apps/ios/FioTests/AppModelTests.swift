import FioKit
import Foundation
import Testing

@testable import Fio

@MainActor struct AppModelTests {
    func make(single: Bool = false) -> AppModel {
        AppModel(
            repository: InMemorySiteRepository.sample, usesSingleStack: single,
            defaults: UserDefaults(suiteName: UUID().uuidString)!)
    }

    @Test func startsOnTheMostRecentSite() async {
        let m = make()
        await m.start()
        #expect(m.siteID == SeedData.homeID)
        #expect(m.index?.site.name == "Lindenweg 12")
    }

    @Test func switchLinkOpensTheAnswer() async {
        let m = make()
        await m.open(URL(string: "https://app.fio.how/s/site_garden/f2")!)
        #expect(m.siteID == SeedData.gardenHouseID)
        #expect(m.tab == .find)
        #expect(m.findPath == [.sw("sw_gh_f2")])
    }

    @Test func portLinkOpensThePanelTab() async {
        let m = make()
        await m.open(URL(string: "fio://site/site_seed/p9")!)
        #expect(m.tab == .panel)
        #expect(m.panelPath == [.port(cabinetID: "cab_main", n: 9)])
    }

    @Test func clipUsesFindStack() async {
        let m = make(single: true)
        await m.open(URL(string: "https://app.fio.how/s/site_seed#fi1")!)
        #expect(m.tab == .find)
        #expect(m.findPath == [.sw("sw_fi1")])
    }

    @Test func pushesOntoTheOpenTab() async {
        let app = make()
        app.tab = .panel
        app.push(.sw("sw_f1"))
        #expect(app.panelPath == [.sw("sw_f1")])
        #expect(app.findPath.isEmpty)

        app.tab = .ask
        app.push(.sw("sw_f2"))
        #expect(app.askPath == [.sw("sw_f2")])
        #expect(app.panelPath == [.sw("sw_f1")])

        let clip = make(single: true)
        clip.tab = .panel
        clip.push(.sw("sw_f1"))
        #expect(clip.findPath == [.sw("sw_f1")])
    }

    @Test func movingAThingOpensItsNewSwitch() async throws {
        let m = make()
        await m.start()
        let old = try #require(m.index?.sw(id: "sw_f2"))
        let thing = try #require(old.things.first)
        m.findPath = [.room("room_kitchen"), .answer(switchID: old.id, thingIDs: [thing.id])]
        let panel = try #require(m.index?.panel(of: old))
        #expect(await m.move(thingID: thing.id, to: SwitchRef(panelId: panel.id, switchId: "sw_f1")))
        #expect(m.findPath == [.room("room_kitchen"), .answer(switchID: "sw_f1", thingIDs: [thing.id])])
        #expect(m.index?.sw(id: "sw_f1")?.things.contains { $0.id == thing.id } == true)
        #expect(m.index?.sw(id: "sw_f2")?.label.isEmpty == true)
    }

    @Test func aSpareCanBeCheckedLater() async throws {
        let m = make()
        await m.start()
        var site = try #require(m.index?.site)
        let ref = SwitchRef(panelId: site.panels[0].id, switchId: "sw_f2")
        try site.apply(.thingRemove(panelId: ref.panelId, switchId: ref.switchId, thingId: site.sw(ref)!.things[0].id))
        try site.apply(.switchUpdate(panelId: ref.panelId, switchId: ref.switchId, patch: SwitchPatch(label: "Spare")))
        await m.store(site)
        m.setMappingState(MappingState(checked: [ref.switchId]), for: site.id)
        await m.checkLater(ref)
        #expect(m.index?.sw(id: ref.switchId)?.label.isEmpty == true)
        #expect(m.mappingState(for: site.id).checked.isEmpty)
    }

    @Test func unknownSiteShowsNotice() async {
        let m = make()
        await m.open(DeepLink(site: "elsewhere"))
        #expect(m.notice != nil)
        #expect(m.siteID == SeedData.homeID)
    }

    @Test func shareLinks() async {
        let m = make()
        await m.start()
        #expect(m.link(for: .sw("sw_fi2"))?.universalURL.absoluteString == "https://app.fio.how/s/site_seed/fi2")
        #expect(m.link(for: .port(cabinetID: "cab_main", n: 3))?.key == "p3")
    }

    @Test func siteWithoutPanelsOpensSetup() async {
        var empty = Site.new(name: "Flat")
        empty.id = "site_flat"
        let m = AppModel(
            repository: InMemorySiteRepository([empty]), defaults: UserDefaults(suiteName: UUID().uuidString)!)
        await m.start()
        #expect(m.flow == .setup("site_flat"))
    }

    @Test func noSitesOpensSetupForANewOne() async {
        let m = AppModel(repository: InMemorySiteRepository([]), defaults: UserDefaults(suiteName: UUID().uuidString)!)
        #expect(!m.hasStarted)
        await m.start()
        #expect(m.flow == .setup(nil))
        #expect(m.hasStarted)
    }

    @Test func clipNeverOpensSetup() async {
        let m = AppModel(
            repository: InMemorySiteRepository([]), usesSingleStack: true,
            defaults: UserDefaults(suiteName: UUID().uuidString)!)
        await m.start()
        #expect(m.flow == nil)
    }

    @Test func editsSaveThroughTheRepository() async throws {
        let m = make()
        await m.start()
        let editor = await m.makeEditor(for: .setup(nil))
        #expect(editor.isDraft)
        let panel = Panel(id: "panel_new", name: "Main panel", roomId: nil, rowCount: 1, slotsPerRow: 12, switches: [])
        #expect(editor.perform([.siteRename(name: "Flat 3"), .panelAdd(panel: panel)]))
        editor.commit()
        let fill = RowFill(panel: editor.site.panels[0], letter: "A")
        #expect(editor.perform(.switchAdd(panelId: "panel_new", switches: fill.fillRest(row: 1))))
        try await Task.sleep(for: .milliseconds(200))
        let saved = try await m.repository.get(editor.site.id)
        #expect(saved?.name == "Flat 3")
        #expect(saved?.panels.first?.switches.count == 12)
        #expect(m.siteID == editor.site.id)
    }

    @Test func printsAreRecordedPerSite() async {
        let m = make()
        await m.start()
        let site = try? await m.repository.get(SeedData.homeID)
        #expect(m.printRecord(for: SeedData.homeID) == nil)
        if let site { m.recordPrint(of: site, at: Date(timeIntervalSince1970: 0)) }
        #expect(
            m.printRecord(for: SeedData.homeID)
                == PrintRecord(version: site?.version ?? -1, date: Date(timeIntervalSince1970: 0)))
        #expect(m.printRecord(for: SeedData.gardenHouseID) == nil)
    }

    @Test func mappingStateIsKeptPerSite() async {
        let m = make()
        m.setMappingState(MappingState(checked: ["sw_f1"]), for: "site_a")
        #expect(m.mappingState(for: "site_a").checked == ["sw_f1"])
        #expect(m.mappingState(for: "site_b").checked.isEmpty)
    }
}
