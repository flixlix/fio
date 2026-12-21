import FioKit
import Foundation
import Observation

enum AppTab: Hashable {
    case find
    case panel
    case rooms
    case network
}

enum Need: String, Hashable, CaseIterable {
    case off
    case job
    case code
}

enum Route: Hashable {
    case module(String)
    case port(cabinetID: String, n: Int)
    case room(String)
    case need(Need)
    case things(Need, roomID: String)
    case wholeRoom(Need, roomID: String)
    case answer(Need, moduleID: String, pointIDs: [String])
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

    var id: String {
        switch self {
        case .setup(let site): "setup-\(site ?? "new")"
        case .mapping(let site): "mapping-\(site)"
        }
    }

    var siteID: SiteID? {
        switch self {
        case .setup(let site): site
        case .mapping(let site): site
        }
    }
}

enum AppDependencies {
    static let repository: any SiteRepository = InMemorySiteRepository.sample
}

@MainActor
@Observable
final class AppModel {
    let repository: any SiteRepository
    let usesSingleStack: Bool
    private let defaults: UserDefaults

    var sites: [SiteSummary] = []
    var siteID: SiteID?
    var index: SiteIndex?
    var loadError: String?
    var isLoading = false

    var tab: AppTab = .find
    var findPath: [Route] = []
    var panelPath: [Route] = []
    var roomsPath: [Route] = []
    var networkPath: [Route] = []
    var query = ""
    var notice: String?
    var flow: Flow?
    var showsLabels = false

    init(repository: any SiteRepository, usesSingleStack: Bool = false, defaults: UserDefaults = .standard) {
        self.repository = repository
        self.usesSingleStack = usesSingleStack
        self.defaults = defaults
    }

    func start() async {
        guard sites.isEmpty else { return }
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
            notice = "This code points to a site that isn't available in the app yet."
            return
        }
        guard let key = link.key, let index, let target = index.target(forKey: key) else { return }
        switch target {
        case .module(let module):
            tab = .find
            findPath = [.module(module.id)]
        case .port(let cabinetID, let n, _) where usesSingleStack:
            findPath = [.port(cabinetID: cabinetID, n: n)]
        case .port(let cabinetID, let n, _):
            tab = .network
            networkPath = [.port(cabinetID: cabinetID, n: n)]
        }
    }

    func link(for route: Route? = nil) -> DeepLink? {
        guard let siteID else { return nil }
        switch route {
        case .module(let id):
            guard let module = index?.module(id: id) else { return DeepLink(site: siteID) }
            return DeepLink(site: siteID, key: index?.key(for: module))
        case .port(let cabinetID, let n):
            return DeepLink(site: siteID, key: index?.key(forPort: n, cabinetID: cabinetID))
        case .answer(_, let id, _):
            return link(for: .module(id))
        case .room, .need, .things, .wholeRoom, nil:
            return DeepLink(site: siteID)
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

    private func resetNavigation() {
        findPath = []
        panelPath = []
        roomsPath = []
        networkPath = []
        query = ""
    }
}
