import FioKit
import SwiftUI

struct SwitchDetailsSection: View {
    let sw: Switch
    let panel: Panel

    @State private var isChanging = false

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack {
                Text("Code, strength and size").font(.fio(.headline, .semibold))
                Spacer()
                Button("Change") { isChanging = true }
                    .font(.fio(.body, .medium))
                    .accessibilityLabel("Change the code, strength and size of \(sw.code)")
            }
            Text([sw.code, sw.rating, plural(sw.slots, "slot")].filter { !$0.isEmpty }.joined(separator: " · "))
        }
        .sheet(isPresented: $isChanging) { SwitchSheet(sw: sw, panel: panel) }
    }
}

struct SwitchPlaceSection: View {
    let sw: Switch
    let panel: Panel

    @Environment(AppModel.self) private var model
    @State private var isMoving = false
    @State private var confirmsRemoval = false
    @State private var failed = false

    private var sides: [Side] { Side.allCases.filter { panel.hasRoom(nextTo: sw, before: $0 == .before) } }

    private enum Side: String, CaseIterable {
        case before = "Before it"
        case after = "After it"
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 20) {
            Button {
                isMoving = true
            } label: {
                Text("Move \(sw.code) to another spot").multilineTextAlignment(.leading)
            }
            .sheet(isPresented: $isMoving) { MoveSwitchSheet(sw: sw, panel: panel) }
            if sides.isEmpty {
                Text("This row is full. To add a switch, make one narrower or add slots in Panel settings.")
                    .foregroundStyle(.secondary)
            } else {
                Menu {
                    ForEach(sides, id: \.self) { side in
                        Button(side.rawValue) { add(side) }
                    }
                } label: {
                    Text("Add a switch next to it").multilineTextAlignment(.leading)
                }
            }
            Button("Remove \(sw.code)", role: .destructive) { confirmsRemoval = true }
                .confirmationDialog("Remove \(sw.code)?", isPresented: $confirmsRemoval, titleVisibility: .visible) {
                    Button("Remove", role: .destructive, action: remove)
                } message: {
                    Text(consequence)
                }
        }
        .font(.fio(.body, .medium))
        .alert("That didn’t save. Try again.", isPresented: $failed) {
            Button("OK", role: .cancel) {}
        }
    }

    private var consequence: String {
        let things = sw.things.isEmpty ? "" : "\(Lookup.things(sw)) \(sw.things.count == 1 ? "goes" : "go") with it."
        let fed = model.index?.switches(fedBy: sw) ?? []
        let feeds = fed.isEmpty ? "" : "fio forgets that it feeds \(Lookup.codes(fed))."
        let lost = [things, feeds].filter { !$0.isEmpty }.joined(separator: " ")
        return lost.isEmpty ? "Its place on the panel stays empty." : lost
    }

    private func add(_ side: Side) {
        Task {
            failed = await !model.addSwitch(
                nextTo: sw, before: side == .before, row: sw.row, inPanel: panel.id)
        }
    }

    private func remove() {
        Task { failed = await !model.remove(sw, from: panel) }
    }
}
