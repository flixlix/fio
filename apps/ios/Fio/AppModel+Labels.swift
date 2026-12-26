import FioKit
import Foundation

extension AppModel {
    func saveSlotWidth(_ width: Double, of panelID: String) async {
        let measured = width == Panel.usualSlotWidth ? nil : width
        let op = SiteOp.panelUpdate(panelId: panelID, patch: PanelPatch(slotWidthMm: .some(measured)))
        guard let site = index?.site, let changed = try? site.applying([op]) else { return }
        await store(changed)
    }

    func forgetLabelLinks() {
        for site in sites { defaults.removeObject(forKey: StorageKeys.labelLink(site.id)) }
    }

    func labelLink(for site: SiteID, using account: Account) async throws -> URL {
        await account.synced?.flush()
        let key = StorageKeys.labelLink(site)
        let saved = defaults.data(forKey: key).flatMap { try? JSONDecoder().decode(LabelLink.self, from: $0) }
        let link = try await account.api.labelLink(for: site, saved: saved)
        defaults.set(try JSONEncoder().encode(link), forKey: key)
        return link.url
    }
}
