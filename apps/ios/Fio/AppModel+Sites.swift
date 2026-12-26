import FioKit
import Foundation

extension AppModel {
    @discardableResult
    func rename(site id: SiteID, to name: String) async -> Bool {
        do {
            guard let saved = try await repository.rename(id, to: name) else {
                siteProblem = "That home isn’t there any more."
                sites = try await repository.list()
                return false
            }
            sites = try await repository.list()
            if siteID == id { index = SiteIndex(saved) }
            siteProblem = nil
            return true
        } catch SiteNameError.empty {
            siteProblem = "A home needs a name."
            return false
        } catch {
            siteProblem = "Couldn’t rename the home: \(error.localizedDescription)"
            return false
        }
    }

    func delete(site id: SiteID) async {
        do {
            try await repository.remove(id)
            sites = try await repository.list()
        } catch {
            siteProblem = "Couldn’t delete the home: \(error.localizedDescription)"
            return
        }
        siteProblem = nil
        defaults.removeObject(forKey: StorageKeys.mapping(id))
        defaults.removeObject(forKey: StorageKeys.printed(id))
        defaults.removeObject(forKey: StorageKeys.labelLink(id))
        guard siteID == id else { return }
        siteID = nil
        index = nil
        resetNavigation()
        if let next = sites.first?.id {
            await select(site: next)
        } else {
            defaults.removeObject(forKey: StorageKeys.lastSiteID)
            showsSites = false
        }
    }
}
