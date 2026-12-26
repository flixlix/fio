import FioKit
import SwiftUI

struct PhotoStepView: View {
    let step: FlowStep

    var body: some View {
        switch step {
        case .photo(let panelID): PanelPhotoView(panelID: panelID)
        case .checkPanel(let panelID): CheckPanelView(panelID: panelID)
        default: EmptyView()
        }
    }
}
