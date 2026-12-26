import FioKit
import SwiftUI

struct PanelPhotoView: View {
    let panelID: String

    @Environment(SiteEditor.self) private var editor
    @Environment(FlowNavigator.self) private var navigator
    @Environment(AppModel.self) private var model
    @Environment(Account.self) private var account

    @State private var photo: UIImage?
    @State private var labels: UIImage?
    @State private var addsLabels = false
    @State private var signsIn = false
    @State private var reading: Task<Void, Never>?
    @State private var problem: String?

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                Text(advice)
                    .font(.fio(.callout))
                    .foregroundStyle(.secondary)
                ProblemText(text: problem).font(.fio(.callout))
                if let photo { PhotoCard(photo: photo) }
                if let labels { PhotoCard(photo: labels) }
                if photo != nil, reading == nil, editor.check == nil {
                    if labels == nil {
                        SecondaryButton("Add a photo of the label list") { addsLabels = true }
                    }
                    Text("fio sends the photo to Claude, made by Anthropic, to read it. fio doesn’t keep it.")
                        .font(.fio(.footnote))
                        .foregroundStyle(.secondary)
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(.horizontal, 16)
            .padding(.vertical, 20)
        }
        .background(Color(.systemGroupedBackground))
        .navigationTitle("Panel photo")
        .flowChrome()
        .flowBottomBar { actions }
        .sheet(isPresented: $addsLabels) {
            VStack(spacing: 12) {
                PhotoSourceButtons { picture in
                    labels = picture.fittedForReading()
                    addsLabels = false
                }
            }
            .padding(16)
            .presentationDetents([.height(180)])
            .presentationBackground(Color(.systemBackground))
        }
        .sheet(isPresented: $signsIn) {
            AccountView()
                .environment(model)
                .environment(account)
                .font(.fio(.body))
        }
        .onChange(of: account.canRead) { _, canRead in
            guard canRead, signsIn else { return }
            signsIn = false
            read()
        }
        .onDisappear { reading?.cancel() }
    }

    private var advice: String {
        if reading != nil { return "Reading your panel. This can take a minute or two." }
        if editor.check != nil { return "fio has read this photo." }
        if photo == nil { return "Open the panel’s door and stand straight in front, with every row in view." }
        return "Can you read the labels yourself? Then fio can too."
    }

    @ViewBuilder private var actions: some View {
        if reading != nil {
            ProgressView().frame(maxWidth: .infinity, minHeight: 50)
        } else if editor.check != nil {
            PrimaryButton("Check the rows", action: check)
            SecondaryButton("Use another photo", action: startOver)
        } else if photo == nil {
            PhotoSourceButtons { photo = $0.fittedForReading() }
        } else {
            PrimaryButton(account.canRead ? "Read the photo" : "Sign in to read the photo", action: read)
            SecondaryButton("Use another photo", action: startOver)
            if problem != nil {
                SecondaryButton("Fill in the rows by hand") { navigator.pop() }
            }
        }
    }

    private func startOver() {
        editor.dropCheck()
        photo = nil
        labels = nil
        problem = nil
    }

    private func check() {
        navigator.push(.checkRow(panelID: panelID, row: 1))
    }

    private func read() {
        guard account.canRead else {
            signsIn = true
            return
        }
        guard let photo, reading == nil else { return }
        problem = nil
        reading = Task {
            defer { reading = nil }
            do {
                let found = try await account.read([photo, labels].compactMap { $0?.panelPhoto })
                guard !Task.isCancelled else { return }
                if editor.fill(panelID: panelID, from: found, photo: photo) { check() }
            } catch FioAPIError.signedOut {
                signsIn = true
            } catch {
                problem = Task.isCancelled ? nil : error.localizedDescription
            }
        }
    }
}

private struct PhotoCard: View {
    let photo: UIImage

    var body: some View {
        Image(uiImage: photo)
            .resizable()
            .scaledToFit()
            .clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
            .frame(maxWidth: .infinity, maxHeight: 340)
            .accessibilityLabel("Your photo")
    }
}
