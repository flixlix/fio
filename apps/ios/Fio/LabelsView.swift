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
    @AppStorage("labels.strips") private var wantsLabels = true
    @AppStorage("labels.table") private var wantsTable = true
    @AppStorage("labels.qrCode") private var wantsCode = true
    @State private var codeProblem: String?
    @State private var panelID = ""
    @State private var row = 1
    @State private var pdf: Data?
    @State private var file: URL?
    @State private var rendered: String?
    @State private var isSavingWidth = false
    @FocusState private var isMeasuring: Bool

    private var printsCode: Bool { account.isSignedIn && wantsCode }
    private var sheet: LabelSheet { LabelSheet(site: site) }
    private var renderKey: String { "\(site.version) \(wantsLabels) \(wantsTable) \(printsCode)" }
    private var isReady: Bool { rendered == renderKey && pdf != nil && !isSavingWidth }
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
            choices
            PrintedBefore(site: site)
            let unnamed = sheet.unnamedCodes
            if wantsLabels, !unnamed.isEmpty {
                Section {
                    Label(
                        "\(Lookup.join(unnamed)) \(unnamed.count == 1 ? "has" : "have") nothing on \(unnamed.count == 1 ? "it" : "them") yet, so \(unnamed.count == 1 ? "it prints" : "they print") with the code only.",
                        systemImage: "questionmark.square.dashed")
                    Button("Map \(unnamed.count == 1 ? "it" : "them") first") { mapFirst() }
                }
            }
            if wantsLabels, let panel {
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

    @ViewBuilder private var choices: some View {
        Section {
            PrintPreview(labels: wantsLabels, table: wantsTable, code: printsCode)
                .listRowBackground(Color.clear)
        }
        Section {
            Group {
                Toggle("Labels", isOn: $wantsLabels)
                Toggle("Table", isOn: $wantsTable)
                if account.isSignedIn {
                    Toggle("QR code", isOn: $wantsCode)
                }
            }
            .toggleStyle(CheckRowStyle())
        } footer: {
            Text(codeNote)
        }
    }

    private var codeNote: String {
        guard account.isSignedIn else {
            return "Sign in to add a QR code that opens a read-only view of this home, for anyone who scans it."
        }
        return codeProblem ?? "Scanning it opens a read-only view of this home. Codes you printed before keep working."
    }

    private func codeLink() async -> URL? {
        codeProblem = nil
        guard printsCode else { return nil }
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
        guard (wantsLabels && !sheet.strips.isEmpty) || wantsTable || link != nil else {
            pdf = nil
            rendered = key
            return
        }
        let data = LabelsPDF.make(site: site, labels: wantsLabels, table: wantsTable, link: link)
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
        let printsNames = wantsLabels || wantsTable
        _ = controller.present(animated: true) { _, completed, _ in
            guard completed, printsNames else { return }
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
