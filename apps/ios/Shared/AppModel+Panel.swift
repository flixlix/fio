import FioKit
import Foundation

extension AppModel {
    func addSwitch(nextTo sw: Switch? = nil, before: Bool = false, row: Int, inPanel panelID: String) async -> Bool {
        guard let site = index?.site, let panel = site.panel(id: panelID) else { return false }
        let new = RowFill(panel: panel, letter: site.letter(ofPanel: panelID)).make(row: row)
        guard await perform(panel.opsToAdd(new, nextTo: sw, before: before)) else { return false }
        addedSwitchID = new.id
        push(.sw(new.id))
        return true
    }

    func remove(_ sw: Switch, from panel: Panel) async -> Bool {
        guard await perform(panel.opsToTakeOut(sw)) else { return false }
        leavePages(of: [sw.id])
        return true
    }

    func remove(_ panel: Panel) async -> Bool {
        guard await perform([.panelRemove(panelId: panel.id)]) else { return false }
        leavePages(of: Set(panel.switches.map(\.id)))
        return true
    }

    private func leavePages(of switchIDs: Set<String>) {
        findPath.removeAll { $0.switchID.map(switchIDs.contains) == true }
        panelPath.removeAll { $0.switchID.map(switchIDs.contains) == true }
    }
}

extension Route {
    fileprivate var switchID: String? {
        switch self {
        case .sw(let id), .answer(let id, _): id
        case .room, .panel, .powerOut: nil
        }
    }
}
