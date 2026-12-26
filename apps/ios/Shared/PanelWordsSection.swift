import FioKit
import SwiftUI

struct PanelWordsSection: View {
    let ref: SwitchRef
    @Binding var words: String

    @Environment(SiteEditor.self) private var editor
    @FocusState private var focused: Bool

    var body: some View {
        Section("Written next to it on the panel") {
            TextField("Optional", text: $words)
                .focused($focused)
                .submitLabel(.done)
        }
        .onAppear {
            if words.isEmpty { words = editor.site.sw(ref)?.panelWords ?? "" }
        }
        .onChange(of: focused) {
            if !focused { editor.write(panelWords: words, on: ref) }
        }
        .onDisappear { editor.write(panelWords: words, on: ref) }
    }
}
