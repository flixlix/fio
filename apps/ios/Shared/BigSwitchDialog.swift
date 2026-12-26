import FioKit
import SwiftUI

struct BigSwitchDialog: ViewModifier {
    @Binding var ref: SwitchRef?
    let onMark: (SwitchRef) -> Void

    @Environment(SiteEditor.self) private var editor
    @State private var ask: Ask?

    private struct Ask {
        var ref: SwitchRef
        var type: SwitchType
        var code: String
        var otherMain: String?

        var title: String {
            if let otherMain { return "\(otherMain) is the main switch" }
            return type == .main ? "Is \(code) the main switch?" : "Does \(code) have a test button?"
        }

        var message: String {
            if let otherMain {
                return "Was that the one you switched off? Switch it back on, then switch off only \(code)."
            }
            return type == .main
                ? "fio will note that \(code) cuts power to everything, and won’t ask what’s on it."
                : "fio will note that \(code) feeds other switches, and won’t ask what’s on it."
        }
    }

    func body(content: Content) -> some View {
        content
            .confirmationDialog(
                "How much went off?",
                isPresented: Binding(get: { ref != nil }, set: { if !$0 { ref = nil } }),
                titleVisibility: .visible,
                presenting: ref
            ) { ref in
                Button("Everything") { confirm(ref, as: .main) }
                Button("Only a part") { confirm(ref, as: .rcd) }
                Button("Cancel", role: .cancel) {}
            }
            .alert(
                ask?.title ?? "",
                isPresented: Binding(get: { ask != nil }, set: { if !$0 { ask = nil } }),
                presenting: ask
            ) { ask in
                if ask.otherMain == nil {
                    Button("Yes") { mark(ask, as: ask.type) }
                    if ask.type == .main {
                        Button("No", role: .cancel) {}
                    } else {
                        Button("No") { mark(ask, as: .other) }
                        Button("Cancel", role: .cancel) {}
                    }
                } else {
                    Button("Try \(ask.code) again", role: .cancel) {}
                }
            } message: { ask in
                Text(ask.message)
            }
    }

    private func confirm(_ ref: SwitchRef, as type: SwitchType) {
        guard let sw = editor.site.sw(ref) else { return }
        if type == .rcd, sw.type == .rcd {
            leaveOut(ref)
            return
        }
        let main = type == .main ? editor.site.mainSwitch(besides: ref) : nil
        ask = Ask(ref: ref, type: type, code: sw.code, otherMain: main?.code)
    }

    private func mark(_ ask: Ask, as type: SwitchType) {
        let patch = SwitchPatch(type: type)
        let ref = ask.ref
        if editor.perform(.switchUpdate(panelId: ref.panelId, switchId: ref.switchId, patch: patch)) {
            if type == .main { onMark(ref) } else { leaveOut(ref) }
        }
    }

    private func leaveOut(_ ref: SwitchRef) {
        editor.updateMapping { state in _ = state.feedsOthers.insert(ref.switchId) }
        onMark(ref)
    }
}
