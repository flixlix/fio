import FioKit
import SwiftUI

struct MoveSwitchSheet: View {
    let sw: Switch

    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    @State private var spot: SwitchMove
    @State private var failed = false

    init(sw: Switch, panel: Panel) {
        self.sw = sw
        _spot = State(initialValue: SwitchMove(sw, in: panel))
    }

    var body: some View {
        NavigationStack {
            ScrollViewReader { proxy in
                ScrollView {
                    VStack(alignment: .leading, spacing: 18) {
                        Text("Tap an empty slot, or a switch to trade places with.")
                            .foregroundStyle(.secondary)
                            .padding(.horizontal, 16)
                        if let index = model.index {
                            PanelDrawing(
                                panel: spot.preview, index: index, selected: spot.moved,
                                onTap: { spot.trade(with: $0) }, spots: spots)
                        }
                        if spot.canUndo { result }
                    }
                    .padding(.vertical, 16)
                }
                .onAppear { proxy.scrollTo(sw.id, anchor: .center) }
                .onChange(of: spot) {
                    withAnimation(.fioSettle) { proxy.scrollTo(sw.id, anchor: .center) }
                }
            }
            .animation(.fioSettle, value: spot)
            .background(Color(.systemGroupedBackground))
            .navigationTitle("Move \(sw.code)")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Save", action: save).disabled(spot.ops.isEmpty)
                }
            }
            .alert("That didn’t save. Try again.", isPresented: $failed) {
                Button("OK", role: .cancel) {}
            }
        }
        .presentationDetents([.large])
    }

    private var spots: PanelSpots {
        PanelSpots(
            canTrade: { spot.canTrade(with: $0) },
            canPut: { spot.canPut(row: $0, slot: $1) },
            put: { spot.put(row: $0, slot: $1) })
    }

    private var result: some View {
        HStack(alignment: .firstTextBaseline, spacing: 12) {
            if let moved = spot.moved {
                Text(Position.sentence(moved, in: spot.preview, panelCount: 1))
            }
            Spacer(minLength: 0)
            Button("Undo") { spot.undo() }.font(.fio(.body, .medium))
        }
        .padding(.horizontal, 16)
    }

    private func save() {
        Task {
            if await model.perform(spot.ops) {
                dismiss()
            } else {
                failed = true
            }
        }
    }
}
