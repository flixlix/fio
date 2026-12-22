import FioKit
import Foundation
import Observation

enum AppTab: Hashable {
    case find
    case panel
    case ask
}

enum Route: Hashable {
    case sw(String)
    case port(cabinetID: String, n: Int)
    case room(String)
    case wholeRoom(String)
    case answer(switchID: String, thingIDs: [String])
    case panel
    case powerOut
}

struct PrintRecord: Codable, Hashable {
    var version: Int
    var date: Date
}

enum StorageKeys {
    static let lastSiteID = "lastSiteID"

    static func mapping(_ site: SiteID) -> String { "mapping.\(site)" }

    static func printed(_ site: SiteID) -> String { "printed.\(site)" }
}

enum Flow: Hashable, Identifiable {
    case setup(SiteID?)
    case mapping(SiteID)
    case mapNext(SiteID)

    var id: String {
        switch self {
        case .setup(let site): "setup-\(site ?? "new")"
        case .mapping(let site): "mapping-\(site)"
        case .mapNext(let site): "map-next-\(site)"
        }
    }

    var siteID: SiteID? {
        switch self {
        case .setup(let site): site
        case .mapping(let site), .mapNext(let site): site
        }
    }
}

enum AppDependencies {
    static let repository: any SiteRepository = InMemorySiteRepository()
}

@MainActor
@Observable
final class AppModel {
    var repository: any SiteRepository
    let usesSingleStack: Bool
    let defaults: UserDefaults

    var sites: [SiteSummary] = []
    var siteID: SiteID?
    var index: SiteIndex?
    var loadError: String?
    var isLoading = false
    var hasStarted = false

    var tab: AppTab = .find
    var findPath: [Route] = []
    var panelPath: [Route] = []
    var askPath: [Route] = []
    var query = ""
    var notice: String?
    var flow: Flow?
    var showsLabels = false
    var showsSites = false
    var wantsNewSite = false
    var movedThingID: String?
    var siteProblem: String?

    init(repository: any SiteRepository, usesSingleStack: Bool = false, defaults: UserDefaults = .standard) {
        self.repository = repository
        self.usesSingleStack = usesSingleStack
        self.defaults = defaults
    }

    func start() async {
        guard sites.isEmpty else { return }
        defer { hasStarted = true }
        do {
            sites = try await repository.list()
            if sites.isEmpty, !usesSingleStack { flow = .setup(nil) }
            let preferred = defaults.string(forKey: StorageKeys.lastSiteID)
            let initial = sites.first { $0.id == preferred }?.id ?? sites.first?.id
            if let initial, siteID == nil { await select(site: initial) }
        } catch {
            loadError = error.localizedDescription
        }
    }

    func select(site: SiteID) async {
        guard site != siteID || index == nil else { return }
        isLoading = true
        defer { isLoading = false }
        do {
            guard let loaded = try await repository.get(site) else { return }
            siteID = site
            index = SiteIndex(loaded)
            loadError = nil
            defaults.set(site, forKey: StorageKeys.lastSiteID)
            resetNavigation()
            if loaded.panels.isEmpty, !usesSingleStack, flow == nil { flow = .setup(site) }
        } catch {
            loadError = error.localizedDescription
        }
    }

    func open(_ url: URL) async {
        guard let link = DeepLink.parse(url) else { return }
        await open(link)
    }

    func open(_ link: DeepLink) async {
        showsLabels = false
        if sites.isEmpty { await start() }
        await select(site: link.site)
        guard siteID == link.site else {
            notice = "This code is for a site that isn’t available in the app yet."
            return
        }
        guard let key = link.key, let index, let target = index.target(forKey: key) else { return }
        switch target {
        case .sw(let sw):
            tab = .find
            findPath = [.sw(sw.id)]
        case .port(let cabinetID, let n, _) where usesSingleStack:
            findPath = [.port(cabinetID: cabinetID, n: n)]
        case .port(let cabinetID, let n, _):
            tab = .panel
            panelPath = [.port(cabinetID: cabinetID, n: n)]
        }
    }

    func link(for route: Route? = nil) -> DeepLink? {
        guard let siteID else { return nil }
        switch route {
        case .sw(let id):
            guard let sw = index?.sw(id: id) else { return DeepLink(site: siteID) }
            return DeepLink(site: siteID, key: index?.key(for: sw))
        case .port(let cabinetID, let n):
            return DeepLink(site: siteID, key: index?.key(forPort: n, cabinetID: cabinetID))
        case .answer(let id, _):
            return link(for: .sw(id))
        case .room, .wholeRoom, .panel, .powerOut, nil:
            return DeepLink(site: siteID)
        }
    }

    func push(_ route: Route) {
        openPath.append(route)
    }

    var openPath: [Route] {
        get { self[keyPath: openPathKey] }
        set { self[keyPath: openPathKey] = newValue }
    }

    private var openPathKey: ReferenceWritableKeyPath<AppModel, [Route]> {
        if usesSingleStack { return \.findPath }
        return switch tab {
        case .find: \.findPath
        case .panel: \.panelPath
        case .ask: \.askPath
        }
    }

    func makeEditor(for flow: Flow) async -> SiteEditor {
        if let id = flow.siteID, let site = try? await repository.get(id) {
            return SiteEditor(model: self, site: site, isDraft: false)
        }
        return SiteEditor(model: self, site: Site.new(name: ""), isDraft: true)
    }

    @discardableResult
    func store(_ site: Site) async -> Site? {
        do {
            let saved = try await repository.save(site)
            sites = try await repository.list()
            if siteID != saved.id {
                siteID = saved.id
                defaults.set(saved.id, forKey: StorageKeys.lastSiteID)
                resetNavigation()
            }
            index = SiteIndex(saved)
            return saved
        } catch {
            loadError = error.localizedDescription
            return nil
        }
    }

    func mappingState(for site: SiteID) -> MappingState {
        guard let data = defaults.data(forKey: StorageKeys.mapping(site)),
            let state = try? JSONDecoder().decode(MappingState.self, from: data)
        else { return MappingState() }
        return state
    }

    func setMappingState(_ state: MappingState, for site: SiteID) {
        guard let data = try? JSONEncoder().encode(state) else { return }
        defaults.set(data, forKey: StorageKeys.mapping(site))
    }

    func printRecord(for site: SiteID) -> PrintRecord? {
        guard let data = defaults.data(forKey: StorageKeys.printed(site)) else { return nil }
        return try? JSONDecoder().decode(PrintRecord.self, from: data)
    }

    func recordPrint(of site: Site, at date: Date = Date()) {
        guard let data = try? JSONEncoder().encode(PrintRecord(version: site.version, date: date)) else { return }
        defaults.set(data, forKey: StorageKeys.printed(site.id))
    }

    func resetNavigation() {
        findPath = []
        panelPath = []
        askPath = []
        query = ""
    }
}
