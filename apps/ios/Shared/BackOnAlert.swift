import SwiftUI

struct BackOnAlert: ViewModifier {
    let code: String?

    @Environment(AppModel.self) private var model
    @Environment(FlowNavigator.self) private var navigator

    func body(content: Content) -> some View {
        content.alert("Is \(code ?? "it") back on?", isPresented: Bindable(navigator).asksBackOn) {
            Button("Yes, it’s on") { model.flow = nil }
            Button("Not yet", role: .cancel) {}
        } message: {
            Text("Check that no switch is still off before you go.")
        }
    }
}
