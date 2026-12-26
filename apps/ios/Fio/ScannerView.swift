import FioKit
import SwiftUI
import VisionKit

struct ScannerSheet: View {
    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    @Environment(\.openURL) private var openURL
    @State private var labels: [ParsedLabel] = []
    @State private var message: String?
    @State private var didOpen = false

    var body: some View {
        NavigationStack {
            content
                .navigationTitle("Scan")
                .navigationBarTitleDisplayMode(.inline)
                .toolbar {
                    ToolbarItem(placement: .confirmationAction) {
                        Button("Done") { dismiss() }
                    }
                }
        }
    }

    @ViewBuilder
    private var content: some View {
        if DataScannerViewController.isSupported && DataScannerViewController.isAvailable {
            DataScanner(onCode: handle(code:), onText: { labels = LabelParser.parse($0) })
                .ignoresSafeArea(edges: .bottom)
                .safeAreaInset(edge: .bottom) { tray }
        } else {
            ContentUnavailableView(
                "Scanning isn't available",
                systemImage: "camera",
                description: Text("This device can't scan, or camera access is turned off for fio in Settings.")
            )
        }
    }

    @ViewBuilder
    private var tray: some View {
        VStack(alignment: .leading, spacing: 8) {
            if let message {
                Text(message).font(.fio(.subheadline))
            } else if labels.isEmpty {
                Text("Point at the QR code on the cabinet, or at a printed label or table.")
                    .font(.fio(.subheadline))
                    .foregroundStyle(.secondary)
            } else {
                Text("Read from the label").font(.fio(.headline, .semibold))
                ScrollView {
                    VStack(alignment: .leading, spacing: 6) {
                        ForEach(Array(labels.enumerated()), id: \.offset) { _, label in
                            ParsedLabelRow(label: label)
                        }
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                }
                .frame(maxHeight: 180)
                Text("Importing these into the panel comes with editing.")
                    .font(.fio(.footnote))
                    .foregroundStyle(.secondary)
            }
        }
        .padding()
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(.regularMaterial)
    }

    private func handle(code: String) {
        guard !didOpen else { return }
        guard let link = DeepLink.parse(code) else {
            message = "That QR code isn't a fio link."
            return
        }
        didOpen = true
        dismiss()
        if let url = URL(string: code), url.scheme == "https", !model.sites.contains(where: { $0.id == link.site }) {
            openURL(url)
            return
        }
        Task { await model.open(link) }
    }
}

struct ParsedLabelRow: View {
    let label: ParsedLabel

    var body: some View {
        switch label {
        case .sw(let code, let type, let rating, let text):
            HStack(spacing: 10) {
                CodeBadge(code, style: type == .rcd ? .rcd : type == .breaker ? .breaker : .neutral, size: .small)
                Text([rating, text].filter { !$0.isEmpty }.joined(separator: " · "))
            }
        case .port(let n, let text, let poe):
            HStack(spacing: 10) {
                CodeBadge(port: n, size: .small)
                Text(poe ? "\(text) · PoE" : text)
            }
        }
    }
}

struct DataScanner: UIViewControllerRepresentable {
    var onCode: (String) -> Void
    var onText: (String) -> Void

    func makeUIViewController(context: Context) -> DataScannerViewController {
        let scanner = DataScannerViewController(
            recognizedDataTypes: [.barcode(symbologies: [.qr]), .text()],
            qualityLevel: .balanced,
            recognizesMultipleItems: true,
            isHighFrameRateTrackingEnabled: false,
            isHighlightingEnabled: true
        )
        scanner.delegate = context.coordinator
        return scanner
    }

    func updateUIViewController(_ scanner: DataScannerViewController, context: Context) {
        context.coordinator.parent = self
        if !scanner.isScanning { try? scanner.startScanning() }
    }

    static func dismantleUIViewController(_ scanner: DataScannerViewController, coordinator: Coordinator) {
        scanner.stopScanning()
    }

    func makeCoordinator() -> Coordinator {
        Coordinator(parent: self)
    }

    @MainActor
    final class Coordinator: NSObject, DataScannerViewControllerDelegate {
        var parent: DataScanner

        init(parent: DataScanner) {
            self.parent = parent
        }

        func dataScanner(
            _ dataScanner: DataScannerViewController, didAdd addedItems: [RecognizedItem], allItems: [RecognizedItem]
        ) {
            handle(allItems)
        }

        func dataScanner(
            _ dataScanner: DataScannerViewController, didUpdate updatedItems: [RecognizedItem],
            allItems: [RecognizedItem]
        ) {
            handle(allItems)
        }

        func dataScanner(_ dataScanner: DataScannerViewController, didTapOn item: RecognizedItem) {
            handle([item])
        }

        private func handle(_ items: [RecognizedItem]) {
            var lines: [String] = []
            for item in items {
                switch item {
                case .barcode(let barcode):
                    if let payload = barcode.payloadStringValue { parent.onCode(payload) }
                case .text(let text):
                    lines.append(text.transcript)
                @unknown default:
                    break
                }
            }
            if !lines.isEmpty { parent.onText(lines.joined(separator: "\n")) }
        }
    }
}
