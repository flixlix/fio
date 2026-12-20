import FioKit
import Foundation
import Observation

enum AppTab: Hashable {
    case find
    case panel
    case rooms
    case network
}

enum Route: Hashable {
    case module(String)
    case port(cabinetID: String, n: Int)
    case room(String)
}

enum StorageKeys {
    static let lastSiteID = "lastSiteID"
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

    init(repository: any SiteRepository, usesSingleStack: Bool = false, defaults: UserDefaults = .standard) {
        self.repository = repository
        self.usesSingleStack = usesSingleStack
        self.defaults = defaults
    }

    func start() async {
        guard sites.isEmpty else { return }
        do {
            sites = try await repository.list()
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
        } catch {
            loadError = error.localizedDescription
        }
    }

    func open(_ url: URL) async {
        guard let link = DeepLink.parse(url) else { return }
        await open(link)
    }

    func open(_ link: DeepLink) async {
        if sites.isEmpty { await start() }
        await select(site: link.site)
        guard siteID == link.site else {
            notice = "This code points to a site that isn't available in the app yet."
            return
        }
        guard let key = link.key, let index, let target = index.target(forKey: key) else { return }
        switch target {
        case .module(let module) where usesSingleStack:
            findPath = [.module(module.id)]
        case .port(let cabinetID, let n, _) where usesSingleStack:
            findPath = [.port(cabinetID: cabinetID, n: n)]
        case .module(let module):
            tab = .panel
            panelPath = [.module(module.id)]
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
        case .room, nil:
            return DeepLink(site: siteID)
        }
    }

    private func resetNavigation() {
        findPath = []
        panelPath = []
        roomsPath = []
        networkPath = []
        query = ""
    }
}
