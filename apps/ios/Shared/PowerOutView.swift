import FioKit
import SwiftUI

struct PowerOutView: View {
    var body: some View {
        SiteContent { index in
            let big = index.switches.filter { $0.type == .main || $0.type == .rcd }
            List {
                Section { SmellNote() }
                if !big.isEmpty {
                    Section {
                        ForEach(big) { sw in
                            NavigationLink(value: Route.sw(sw.id)) {
                                SwitchRow(sw: sw, title: index.summary(of: sw), detail: index.location(of: sw))
                            }
                        }
                    } header: {
                        Text("Is one of these down?")
                    } footer: {
                        Text("Tap it for the steps.")
                    }
                }
                Section("Is a narrow one down?") {
                    Text("Unplug what you used last, then push it all the way up.")
                    Text("If it drops again, leave it off and call an electrician.")
                }
                Section("Are they all up?") {
                    Text("Look outside. If the street is dark too, wait or call your power company.")
                }
            }
            .listStyle(.insetGrouped)
        }
        .navigationTitle("The power is out")
        .toolbarTitleDisplayMode(.inline)
    }
}

struct SmellNote: View {
    var body: some View {
        Label("Burning smell or smoke? Leave it off and call an electrician.", systemImage: "flame")
    }
}

struct BackOn: View {
    let code: String

    var body: some View {
        Label {
            Text("Switch \(code) back on.").font(.fio(.title3, .semibold))
        } icon: {
            Image(systemName: "arrow.uturn.up.circle.fill").font(.title2).foregroundStyle(Color.fioAccent)
        }
        .padding(16)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(
            Color(.secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
    }
}

struct BigSwitchDialog: ViewModifier {
    @Binding var ref: SwitchRef?
    let onMark: (SwitchRef) -> Void

    @Environment(SiteEditor.self) private var editor

    func body(content: Content) -> some View {
        content.confirmationDialog(
            "How much went off?",
            isPresented: Binding(get: { ref != nil }, set: { if !$0 { ref = nil } }),
            titleVisibility: .visible,
            presenting: ref
        ) { ref in
            Button("Everything") { mark(ref, as: .main) }
            Button("Only a part") { mark(ref, as: .rcd) }
            Button("Cancel", role: .cancel) {}
        }
    }

    private func mark(_ ref: SwitchRef, as type: SwitchType) {
        let patch = SwitchPatch(type: type)
        if editor.perform(.switchUpdate(panelId: ref.panelId, switchId: ref.switchId, patch: patch)) { onMark(ref) }
    }
}

struct SaveWorkNote: View {
    var body: some View {
        Label(
            "Save your work first. Computers and the router may go off.", systemImage: "exclamationmark.triangle"
        )
        .font(.fio(.body))
    }
}
