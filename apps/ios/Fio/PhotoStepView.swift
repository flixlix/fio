import FioKit
import SwiftUI

struct PhotoStepView: View {
    let step: FlowStep

    var body: some View {
        switch step {
        case .photo(let panelID): PanelPhotoView(panelID: panelID)
        case .checkRow(let panelID, let row): CheckRowView(panelID: panelID, row: row).id(row)
        default: EmptyView()
        }
    }
}
