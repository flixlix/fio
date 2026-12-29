import FioKit
import SwiftUI

struct FlowView: View {
    let flow: Flow

    @Environment(AppModel.self) private var model
    @Environment(\.photoSteps) private var photoSteps
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var editor: SiteEditor?
    @State private var navigator = FlowNavigator()

    private var showsIntro: Bool {
        guard case .setup = flow, !navigator.introDone else { return false }
        return model.sites.isEmpty
    }

    var body: some View {
        Group {
            if showsIntro {
                IntroView(
                    onReady: { withAnimation(.fioSettle) { navigator.introDone = true } },
                    onExample: { Task { await model.addExample() } }
                )
                .transition(reduceMotion ? .opacity : .move(edge: .leading).combined(with: .opacity))
            } else if let editor {
                NavigationStack(path: $navigator.path) {
                    root
                        .navigationDestination(for: FlowStep.self) { destination($0) }
                }
                .environment(editor)
                .environment(navigator)
                .transition(reduceMotion ? .opacity : .move(edge: .trailing).combined(with: .opacity))
                .alert("That didn’t work", isPresented: problemShown(editor)) {
                    Button("OK", role: .cancel) {}
                } message: {
                    Text(editor.problem ?? "")
                }
                .modifier(BackOnAlert(code: navigator.switchedOff.flatMap { editor.site.sw($0) }?.code))
            } else {
                ProgressView()
            }
        }
        .tint(.fioAccent)
        .task {
            guard editor == nil else { return }
            if case .mapNext(_, let ref) = flow { navigator.path = [.nextSwitch(ref)] }
            if case .addThing(_, let roomID) = flow {
                navigator.lastRoomID = roomID
                navigator.path = [.name(nil)]
            }
            editor = await model.makeEditor(for: flow)
        }
    }

    @ViewBuilder
    private var root: some View {
        switch flow {
        case .setup: StartView()
        case .mapping, .mapNext, .addThing: ChooseWayView()
        case .rooms: RoomsSetupView(isLastStep: true)
        }
    }

    @ViewBuilder
    private func destination(_ step: FlowStep) -> some View {
        switch step {
        case .oneThing: OneThingView()
        case .size(let panelID): PanelSizeView(panelID: panelID)
        case .fill(let panelID, let row): FillRowView(panelID: panelID, row: row)
        case .photo, .checkPanel: photoSteps?.view(step)
        case .rooms: RoomsSetupView()
        case .choose: ChooseWayView(celebratesSetup: true)
        case .nextSwitch(let ref): NextSwitchView(requested: ref)
        case .walk(let ref): WalkView(ref: ref)
        case .name(let thing): NameThingView(prefill: thing)
        case .flip(let thing, let hunch): FlipView(thing: thing, hunch: hunch)
        case .review: MappingReviewView()
        }
    }

    private func problemShown(_ editor: SiteEditor) -> Binding<Bool> {
        Binding(get: { editor.problem != nil }, set: { if !$0 { editor.problem = nil } })
    }
}

private struct FlowChrome: ViewModifier {
    @Environment(AppModel.self) private var model
    @Environment(SiteEditor.self) private var editor
    @Environment(FlowNavigator.self) private var navigator

    @State private var confirmsLeaving = false

    func body(content: Content) -> some View {
        content
            .toolbar {
                if navigator.path.isEmpty {
                    ToolbarItem(placement: .cancellationAction) {
                        Button(editor.isDraft ? "Cancel" : "Close", action: leave)
                    }
                } else {
                    ToolbarItem(placement: .topBarTrailing) {
                        Button(editor.isDraft ? "Cancel" : "Close", systemImage: "xmark", action: close)
                            .labelStyle(.iconOnly)
                            .confirmationDialog(
                                "Leave without saving the panel?", isPresented: $confirmsLeaving,
                                titleVisibility: .visible
                            ) {
                                Button("Leave", role: .destructive, action: leave)
                            } message: {
                                Text("What fio read from the photo goes away.")
                            }
                    }
                }
            }
    }

    private func close() {
        if editor.check == nil { leave() } else { confirmsLeaving = true }
    }

    private func leave() {
        guard editor.isDraft, model.sites.isEmpty else {
            navigator.leave(model)
            return
        }
        navigator.path = []
        withAnimation(.fioSettle) { navigator.introDone = false }
    }
}

extension View {
    func flowChrome() -> some View {
        modifier(FlowChrome())
    }
}

struct LeadSection: View {
    let text: String

    init(_ text: String) {
        self.text = text
    }

    var body: some View {
        Section {
        } header: {
            Text(text)
                .font(.fio(.callout))
                .foregroundStyle(Color(.secondaryLabel))
                .textCase(nil)
                .listRowInsets(EdgeInsets())
        }
    }
}
