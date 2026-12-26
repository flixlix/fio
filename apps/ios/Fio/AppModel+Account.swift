import FioKit
import Foundation

extension AppModel {
    func use(_ repository: any SiteRepository) async {
        self.repository = repository
        hasStarted = false
        sites = []
        siteID = nil
        index = nil
        flow = nil
        resetNavigation()
        await start()
    }

    func join(_ repository: any SiteRepository) async {
        guard flow != nil || editsLabels else { return await use(repository) }
        self.repository = repository
        if let list = try? await repository.list(), !list.isEmpty { sites = list }
    }

    func reloadSites() async {
        guard flow == nil, let list = try? await repository.list() else { return }
        sites = list
        guard let siteID else {
            if let first = list.first?.id { await select(site: first) }
            return
        }
        guard list.contains(where: { $0.id == siteID }) else {
            self.siteID = nil
            index = nil
            resetNavigation()
            if let next = list.first?.id { await select(site: next) }
            return
        }
        if let site = try? await repository.get(siteID), site != index?.site {
            index = SiteIndex(site)
        }
    }
}
