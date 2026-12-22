import FioKit
import SwiftUI

struct WrongSwitchSheet: View {
    let sw: Switch
    let panel: Panel
    let things: [Thing]
    let site: Site

    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    @State private var thingID: String?
    @State private var target: SwitchRef?
    @State private var failed = false

    init(sw: Switch, panel: Panel, things: [Thing], site: Site) {
        self.sw = sw
        self.panel = panel
        self.things = things
        self.site = site
        _thingID = State(initialValue: things.count == 1 ? things.first?.id : nil)
    }

    private var thing: Thing? { things.first { $0.id == thingID } }

    var body: some View {
        NavigationStack {
            Form {
                if things.count > 1 {
                    Section("What went off?") {
                        ForEach(things) { choice($0) }
                    }
                }
                Section("Which switch did it?") {
                    SwitchPicker(
                        site: site, selection: $target,
                        canPick: { $0.type == .breaker && $0.id != sw.id },
                        start: SwitchRef(panelId: panel.id, switchId: sw.id)
                    )
                    .padding(.vertical, 8)
                }
            }
            .navigationTitle("Another switch")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
            }
            .flowBottomBar {
                PrimaryButton(action, action: move)
                    .disabled(thing == nil || target == nil)
            }
            .alert("That didn’t save. Try again.", isPresented: $failed) {
                Button("OK", role: .cancel) {}
            }
        }
        .presentationDetents(things.count > 1 ? [.large] : [.medium, .large])
    }

    private var action: String {
        guard let thing, let target, let code = site.sw(target)?.code else { return "Move it" }
        return "Move \(thing.name) to \(code)"
    }

    private func choice(_ thing: Thing) -> some View {
        Button {
            thingID = thing.id
        } label: {
            HStack {
                Text(thing.name)
                Spacer()
                if thing.id == thingID {
                    Image(systemName: "checkmark").foregroundStyle(Color.fioAccent)
                }
            }
        }
        .tint(.primary)
        .accessibilityAddTraits(thing.id == thingID ? .isSelected : [])
    }

    private func move() {
        guard let thing, let target else { return }
        Task {
            if await model.move(thingID: thing.id, to: target) {
                dismiss()
            } else {
                failed = true
            }
        }
    }
}
