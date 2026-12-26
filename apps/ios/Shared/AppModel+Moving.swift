import FioKit
import Foundation

extension AppModel {
    func move(thingID: String, to target: SwitchRef) async -> Bool {
        guard let site = index?.site else { return false }
        let ops = site.opsToMove(thingID: thingID, to: target)
        guard !ops.isEmpty, let moved = try? site.applying(ops), await store(moved) != nil else { return false }
        movedThingID = thingID
        let route = Route.answer(switchID: target.switchId, thingIDs: [thingID])
        if tab == .panel, !usesSingleStack {
            panelPath = panelPath.dropLast() + [route]
        } else {
            findPath = findPath.dropLast() + [route]
        }
        return true
    }

    func perform(_ ops: [SiteOp]) async -> Bool {
        guard !ops.isEmpty else { return true }
        guard let site = index?.site, let changed = try? site.applying(ops) else { return false }
        return await store(changed) != nil
    }

    func start(_ draft: Site, with panel: Panel, showing thing: Thing) async -> Bool {
        let name = draft.name.isEmpty ? "My home" : draft.name
        guard let sw = panel.switches.last,
            let site = try? draft.applying([.siteRename(name: name), .panelAdd(panel: panel)]),
            await store(site) != nil
        else { return false }
        flow = nil
        tab = .find
        findPath = [.answer(switchID: sw.id, thingIDs: [thing.id])]
        return true
    }

    func saveElectrician(_ phone: String) async -> Bool {
        guard let site = index?.site, let changed = try? site.applying([.electricianSet(phone: phone)]) else {
            return false
        }
        return await store(changed) != nil
    }

    func checkLater(_ ref: SwitchRef) async {
        guard let site = index?.site, let changed = try? site.applying(site.opsToCheckAgain(ref)),
            await store(changed) != nil
        else { return }
        var state = mappingState(for: site.id)
        state.checked.remove(ref.switchId)
        setMappingState(state, for: site.id)
    }
}
