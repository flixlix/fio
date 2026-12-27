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
        findPath.removeAll { $0.switchID == sw.id }
        panelPath.removeAll { $0.switchID == sw.id }
        return true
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
