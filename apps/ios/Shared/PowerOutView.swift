import FioKit
import SwiftUI

struct PowerOutView: View {
    var body: some View {
        SiteContent { index in
            let big = index.switches.filter { $0.type == .main || $0.type == .rcd }
            List {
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
                Section { SmellNote() }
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
            .font(.fio(.footnote))
            .foregroundStyle(.secondary)
    }
}

struct BackOn: View {
    let code: String

    var body: some View {
        Text("Switch \(code) back on.").font(.fio(.title3, .semibold))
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
