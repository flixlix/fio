import FioKit
import SwiftUI

struct PowerOutView: View {
    var body: some View {
        SiteContent { index in
            let big = index.switches.filter { $0.type == .main || $0.type == .rcd }
            List {
                Section {
                    SmellNote()
                    ElectricianRow(phone: index.site.electricianPhone ?? "")
                }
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
                        Text(
                            big.contains { $0.type == .rcd }
                                ? "The RCD is the one with the test button. Tap it for the steps."
                                : "Tap it for the steps.")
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

struct ElectricianRow: View {
    let phone: String

    @Environment(AppModel.self) private var model
    @State private var editing = false
    @State private var failed = false
    @State private var text = ""

    private var call: URL? {
        phone.isEmpty ? nil : URL(string: "tel:\(phone.filter { "0123456789+*".contains($0) })")
    }

    var body: some View {
        if let call {
            Link(destination: call) { Label("Call \(phone)", systemImage: "phone") }
        }
        if !model.usesSingleStack {
            Button(phone.isEmpty ? "Save your electrician’s number" : "Change the number") {
                text = phone
                editing = true
            }
            .alert("Your electrician’s number", isPresented: $editing) {
                TextField("Phone number", text: $text).keyboardType(.phonePad)
                Button("Save") { Task { failed = await !model.saveElectrician(String(text.prefix(40))) } }
                Button("Cancel", role: .cancel) {}
            }
            .alert("That didn’t save. Try again.", isPresented: $failed) {
                Button("OK", role: .cancel) {}
            }
        }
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

struct SaveWorkNote: View {
    var body: some View {
        Label(
            "Save your work first. Computers and the router may go off.", systemImage: "exclamationmark.triangle"
        )
        .font(.fio(.body))
    }
}
