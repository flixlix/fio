import FioKit
import Foundation

extension AppModel {
    func move(thingID: String, to target: SwitchRef) async -> Bool {
        guard let site = index?.site else { return false }
        let ops = site.opsToMove(thingID: thingID, to: target)
        guard !ops.isEmpty, let moved = try? site.applying(ops), await store(moved) != nil else { return false }
        let route = Route.answer(switchID: target.switchId, thingIDs: [thingID])
        if tab == .panel, !usesSingleStack {
            panelPath = panelPath.dropLast() + [route]
        } else {
            findPath = findPath.dropLast() + [route]
        }
        return true
    }
}
