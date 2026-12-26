import FioKit
import SwiftUI

struct WrongSwitchSheet: View {
    let sw: Switch
    let panel: Panel
    let things: [Thing]
    let index: SiteIndex

    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    @State private var thingID: String?
    @State private var target: SwitchRef?
    @State private var failed = false

    init(sw: Switch, panel: Panel, things: [Thing], index: SiteIndex) {
        self.sw = sw
        self.panel = panel
        self.things = things
        self.index = index
        _thingID = State(initialValue: things.count == 1 ? things.first?.id : nil)
    }

    private var site: Site { index.site }
    private var thing: Thing? { things.first { $0.id == thingID } }

    var body: some View {
        NavigationStack {
            Form {
                if things.count > 1 {
                    Section("What went off?") {
                        ForEach(things) { thing in
                            choice(isOn: thing.id == thingID) {
                                thingID = thing.id
                            } label: {
                                Text(thing.name)
                            }
                        }
                    }
                }
                Section("Which switch did it?") {
                    ForEach(index.othersToTry(insteadOf: sw, for: thing.map { [$0] } ?? things)) { other in
                        choice(isOn: target?.switchId == other.id) {
                            target = SwitchRef(panelId: panel.id, switchId: other.id)
                        } label: {
                            SwitchRow(sw: other, title: index.summary(of: other), detail: index.location(of: other))
                        }
                    }
                }
                Section {
                    SwitchPicker(
                        site: site, selection: $target,
                        canPick: { site.mapsThings($0) && $0.id != sw.id },
                        start: SwitchRef(panelId: panel.id, switchId: sw.id)
                    )
                    .padding(.vertical, 8)
                } header: {
                    Text("Or find it on the panel")
                } footer: {
                    if let unprotected { Text("Nothing with a test button feeds \(unprotected).") }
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
        .presentationDetents([.large])
    }

    private var action: String {
        guard let thing, let target, let code = site.sw(target)?.code else { return "Move it" }
        return "Move \(thing.name) to \(code)"
    }

    private var unprotected: String? {
        guard hasTestButton(above: sw), let target, let other = site.sw(target), !hasTestButton(above: other)
        else { return nil }
        return other.code
    }

    private func hasTestButton(above sw: Switch) -> Bool {
        index.feeders(of: sw).contains { $0.type == .rcd }
    }

    private func choice(
        isOn: Bool, action: @escaping () -> Void, @ViewBuilder label: () -> some View
    ) -> some View {
        Button(action: action) {
            HStack {
                label()
                Spacer()
                if isOn {
                    Image(systemName: "checkmark").foregroundStyle(Color.fioAccent)
                }
            }
        }
        .tint(.primary)
        .accessibilityAddTraits(isOn ? .isSelected : [])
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
