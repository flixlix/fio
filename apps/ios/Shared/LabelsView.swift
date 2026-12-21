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
    @State private var panelID = ""
    @State private var row = 1
    @State private var pdf: Data?
    @State private var file: URL?

    private var sheet: LabelSheet { LabelSheet(site: site) }
    private var panel: Panel? { site.panels.first { $0.id == panelID } ?? site.panels.first }
    private var link: URL { DeepLink(site: site.id).universalURL }

    var body: some View {
        let sheet = sheet
        List {
            Section {
                LeadText(
                    "One A4 sheet of strips: cut along the lines and stick each strip under its row. A second page holds the QR code and the full table for the panel door."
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
            Section("On the sheet") {
                item("ruler", "Strips for each row", "\(plural(sheet.strips.count, "strip")), 17.5 mm per slot")
                item("qrcode", "QR code for the door", "Opens \(site.name) in fio, no app needed")
                item("tablecells", "Full table", "For when there’s no signal")
            }
            let long = sheet.longCodes
            if !long.isEmpty {
                Section {
                    Label(
                        "\(Lookup.join(long)) \(long.count == 1 ? "has a long label" : "have long labels") and \(long.count == 1 ? "prints" : "print") smaller.",
                        systemImage: "textformat.size.smaller")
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
                    let strips = sheet.strips(inPanel: panel.id, row: row)
                    if strips.allSatisfy({ $0.cells.isEmpty }) {
                        Text("Nothing in this row yet.").foregroundStyle(.secondary)
                    }
                    ForEach(strips) { strip in
                        if !strip.cells.isEmpty { StripPreview(strip: strip) }
                    }
                } header: {
                    Text("Preview")
                } footer: {
                    Text("Shown smaller than the print. Each box is one slot wide on paper.")
                }
            }
        }
        .listStyle(.insetGrouped)
        .flowBottomBar {
            PrimaryButton("Print") { startPrint() }
                .disabled(pdf == nil)
            if let file {
                ShareLink(item: file) {
                    Text("Save or send the PDF")
                        .font(.fio(.body, .medium))
                        .frame(maxWidth: .infinity, minHeight: 52)
                        .background(Color(.tertiarySystemFill), in: Capsule())
                }
            }
        }
        .onAppear {
            if panelID.isEmpty { panelID = site.panels.first?.id ?? "" }
        }
        .onChange(of: panelID) { row = 1 }
        .task(id: site.version) { render() }
    }

    private func item(_ symbol: String, _ title: String, _ detail: String) -> some View {
        Label {
            VStack(alignment: .leading, spacing: 2) {
                Text(title).font(.fio(.body, .medium))
                Text(detail).font(.fio(.subheadline)).foregroundStyle(.secondary)
            }
        } icon: {
            Image(systemName: symbol).foregroundStyle(Color.fioAccent)
        }
    }

    private func render() {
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
    }

    private func startPrint() {
        guard let pdf else { return }
        let info = UIPrintInfo.printInfo()
        info.outputType = .general
        info.jobName = "\(site.name) labels"
        let controller = UIPrintInteractionController.shared
        controller.printInfo = info
        controller.printingItem = pdf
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

struct StripPreview: View {
    let strip: LabelStrip
    @State private var width: CGFloat = 0

    private var scale: CGFloat {
        guard width > 0 else { return 2 }
        return max(2.6, min(3.6, width / CGFloat(strip.widthMillimetres)))
    }

    private var scrolls: Bool { CGFloat(strip.widthMillimetres) * scale > width + 1 }

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            if strip.part > 1 {
                Text("Part \(strip.part)").font(.fio(.footnote)).foregroundStyle(.secondary)
            }
            ScrollView(.horizontal, showsIndicators: scrolls) {
                HStack(spacing: 0) {
                    ForEach(strip.cells, id: \.moduleId) { cell in
                        VStack(alignment: .leading, spacing: 1) {
                            Text(cell.code).font(.fio(.caption, .semibold, mono: true))
                            Text(cell.text)
                                .font(.fio(.caption2))
                                .lineLimit(2)
                                .minimumScaleFactor(0.75)
                        }
                        .padding(4)
                        .frame(width: CGFloat(cell.widthMillimetres) * scale, height: 72, alignment: .topLeading)
                        .background(cell.isLong ? Color.fioOff.opacity(0.3) : Color.white)
                        .overlay {
                            Rectangle()
                                .strokeBorder(style: StrokeStyle(lineWidth: 1, dash: [3, 2]))
                                .foregroundStyle(Color.gray)
                        }
                        .accessibilityElement(children: .combine)
                    }
                }
                .foregroundStyle(Color.black)
            }
            .scrollDisabled(!scrolls)
            .onGeometryChange(for: CGFloat.self) {
                $0.size.width
            } action: {
                width = $0
            }
            if scrolls {
                Label("Swipe the strip for the rest of the row", systemImage: "arrow.left.and.right")
                    .font(.fio(.footnote))
                    .foregroundStyle(.secondary)
            }
        }
        .padding(.vertical, 4)
    }
}
