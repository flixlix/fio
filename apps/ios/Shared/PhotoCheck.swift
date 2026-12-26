import FioKit
import SwiftUI
import UIKit

struct PhotoCheck {
    let before: Site
    let panelID: String
    let photo: UIImage
    let rows: [PanelReading.Row]
    var switches: [String: ReadSwitch]

    func doubts(on sw: Switch) -> Set<ReadingDoubt> {
        switches[sw.id]?.doubts ?? []
    }
}

struct PhotoSteps {
    let view: @MainActor (FlowStep) -> AnyView
}

extension EnvironmentValues {
    @Entry var photoSteps: PhotoSteps?
}

extension SiteEditor {
    @discardableResult
    func fill(panelID: String, from reading: PanelReading, photo: UIImage) -> Bool {
        dropCheck()
        guard let panel = site.panel(id: panelID) else { return false }
        let read = reading.filling(panel, letter: letter(ofPanel: panelID))
        check = PhotoCheck(
            before: site, panelID: panelID, photo: photo, rows: reading.rows, switches: read.switches)
        guard perform(read.ops) else {
            check = nil
            return false
        }
        return true
    }

    func dropCheck() {
        guard let check else { return }
        restore(check.before)
        self.check = nil
    }

    func keepCheck() {
        guard let panelID = check?.panelID, let panel = site.panel(id: panelID) else { return }
        let letter = letter(ofPanel: panelID)
        check = nil
        perform([.panelUpdate(panelId: panelID, patch: PanelPatch())] + panel.opsToCountCodes(letter: letter))
    }

    func settle(_ sw: Switch, _ doubts: Set<ReadingDoubt> = [.width, .label]) {
        check?.switches[sw.id]?.doubts.subtract(doubts)
    }

    func addRead(nextTo sw: Switch?, before: Bool, row: Int, inPanel panelID: String) -> String? {
        guard let panel = site.panel(id: panelID) else { return nil }
        let new = RowFill(panel: panel, letter: letter(ofPanel: panelID)).make(row: row)
        return correct(panel.opsToAdd(new, nextTo: sw, before: before), inPanel: panelID) ? new.id : nil
    }

    @discardableResult
    func correct(_ ops: [SiteOp], inPanel panelID: String) -> Bool {
        let letter = letter(ofPanel: panelID)
        guard perform(ops), let panel = site.panel(id: panelID) else { return false }
        return perform(panel.opsToCountCodes(letter: letter))
    }
}
