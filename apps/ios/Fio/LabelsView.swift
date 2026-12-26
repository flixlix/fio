import FioKit
import SwiftUI
import UIKit

struct LabelsView: View {
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            SiteContent { index in
                LabelsContent(site: index.site)
            }
            .navigationTitle("Print labels")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Done") { dismiss() }
                }
            }
        }
        .tint(.fioAccent)
    }
}

private struct LabelsContent: View {
    let site: Site

    @Environment(AppModel.self) private var model
    @Environment(Account.self) private var account
    @AppStorage("labels.qrCode") private var wantsCode = true
    @State private var codeProblem: String?
    @State private var panelID = ""
    @State private var row = 1
    @State private var pdf: Data?
    @State private var file: URL?
    @State private var rendered: RenderKey?
    @State private var isSavingWidth = false
    @FocusState private var isMeasuring: Bool

    private var sheet: LabelSheet { LabelSheet(site: site) }
    private var renderKey: RenderKey { RenderKey(version: site.version, wantsCode: wantsCode) }
    private var isReady: Bool { rendered == renderKey && !isSavingWidth }
    private var panel: Panel? { site.panels.first { $0.id == panelID } ?? site.panels.first }

    var body: some View {
        ScrollViewReader { list in
            sections
                .onReceive(NotificationCenter.default.publisher(for: UIResponder.keyboardDidShowNotification)) { _ in
                    guard isMeasuring else { return }
                    withAnimation { list.scrollTo(RowWidthField.rowID, anchor: .center) }
                }
        }
    }

    @ViewBuilder private var sections: some View {
        let sheet = sheet
        List {
            Section {
                LeadText(
                    "Strips to cut out and stick under each row, plus a page with the QR code and the full table for the panel door."
                )
            }
            if let record = model.printRecord(for: site.id), site.version > record.version {
                Section {
                    Label {
                        VStack(alignment: .leading, spacing: 2) {
                            Text("\(plural(site.version - record.version, "change")) since you printed").font(
                                .fio(.body, .semibold))
                            Text(
                                "Printed \(record.date.formatted(date: .abbreviated, time: .omitted)). Print again so the labels match the panel."
                            )
                            .font(.fio(.subheadline))
                            .foregroundStyle(.secondary)
                        }
                    } icon: {
                        Image(systemName: "clock.arrow.circlepath").foregroundStyle(Color.fioOff)
                    }
                }
            }
            let unnamed = sheet.unnamedCodes
            if !unnamed.isEmpty {
                Section {
                    Label(
                        "\(Lookup.join(unnamed)) \(unnamed.count == 1 ? "has" : "have") nothing on \(unnamed.count == 1 ? "it" : "them") yet, so \(unnamed.count == 1 ? "it prints" : "they print") with the code only.",
                        systemImage: "questionmark.square.dashed")
                    Button("Map \(unnamed.count == 1 ? "it" : "them") first") { mapFirst() }
                }
            }
            if let panel {
                Section {
                    if site.panels.count > 1 {
                        Picker("Panel", selection: $panelID) {
                            ForEach(site.panels) { Text($0.name).tag($0.id) }
                        }
                        .pickerStyle(.segmented)
                    }
                    RowStepper(row: $row, count: max(1, panel.rowCount))
                        .listRowSeparator(.hidden)
                    let strips = sheet.strips(inPanel: panel.id, row: row)
                    if strips.allSatisfy({ $0.cells.isEmpty }) {
                        Text("Nothing in this row yet.").foregroundStyle(.secondary)
                    }
                    ForEach(strips) { strip in
                        if !strip.cells.isEmpty { StripPreview(strip: strip) }
                    }
                } header: {
                    Text("Preview")
                }
                if let measured = panel.rowToMeasure {
                    RowWidthField(
                        panel: panel, row: measured, isSaving: $isSavingWidth, isFocused: $isMeasuring
                    )
                    .id(panel.id)
                }
            }
            Section {
                if account.isSignedIn {
                    Toggle("Add QR code", isOn: $wantsCode)
                }
            } footer: {
                Text(codeNote)
            }
        }
        .listStyle(.insetGrouped)
        .toolbar {
            if isMeasuring {
                ToolbarItem(placement: .confirmationAction) {
                    Button("Save") { isMeasuring = false }
                }
            }
        }
        .flowBottomBar(hidden: isMeasuring) {
            PrimaryButton("Print") { startPrint() }
                .disabled(!isReady)
            if let file {
                ShareLink(item: file) {
                    Text("Save or send the PDF")
                        .font(.fio(.body, .medium))
                        .frame(maxWidth: .infinity, minHeight: 52)
                        .background(Color(.tertiarySystemFill), in: Capsule())
                }
                .disabled(!isReady)
            }
        }
        .onAppear {
            if panelID.isEmpty { panelID = site.panels.first?.id ?? "" }
        }
        .onChange(of: panelID) { row = 1 }
        .task(id: renderKey) { await render() }
    }

    private var codeNote: String {
        guard account.isSignedIn else {
            return "Sign in to add a QR code that opens a read-only view of this home, for anyone who scans it."
        }
        return codeProblem ?? "Scanning it opens a read-only view of this home. Codes you printed before keep working."
    }

    private func codeLink() async -> URL? {
        codeProblem = nil
        guard account.isSignedIn, wantsCode else { return nil }
        do {
            return try await model.labelLink(for: site.id, using: account)
        } catch {
            codeProblem = "There is no QR code on this print: \(error.localizedDescription)"
            return nil
        }
    }

    private func render() async {
        let key = renderKey
        let link = await codeLink()
        guard !Task.isCancelled else { return }
        let data = LabelsPDF.make(site: site, link: link)
        pdf = data
        let name = site.name.isEmpty ? "fio" : site.name.replacingOccurrences(of: "/", with: "-")
        let url = FileManager.default.temporaryDirectory.appending(path: "\(name) labels.pdf")
        do {
            try data.write(to: url, options: .atomic)
            file = url
        } catch {
            file = nil
        }
        rendered = key
    }

    private func startPrint() {
        guard let pdf else { return }
        let info = UIPrintInfo.printInfo()
        info.outputType = .general
        info.jobName = "\(site.name) labels"
        let controller = UIPrintInteractionController.shared
        controller.printInfo = info
        controller.printPageRenderer = ActualSizePrinter(pdf: pdf)
        let site = site
        let model = model
        _ = controller.present(animated: true) { _, completed, _ in
            guard completed else { return }
            Task { @MainActor in model.recordPrint(of: site) }
        }
    }

    private func mapFirst() {
        let id = site.id
        model.showsLabels = false
        Task { @MainActor in
            try? await Task.sleep(for: .milliseconds(450))
            model.flow = .mapping(id)
        }
    }
}

private struct RenderKey: Equatable {
    var version: Int
    var wantsCode: Bool
}
