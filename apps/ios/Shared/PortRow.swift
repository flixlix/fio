import FioKit
import SwiftUI
import UIKit

struct PortRow: View {
    let item: CabinetPort
    let index: SiteIndex

    private var port: Port { item.port }

    var body: some View {
        HStack(spacing: 12) {
            CodeBadge(port: port.n, size: .small)
            VStack(alignment: .leading, spacing: 1) {
                Text(index.title(ofPort: port.n, cabinetID: item.cabinetID))
                Text(port.poe ? "\(port.deviceText) · PoE" : port.deviceText)
                    .font(.fio(.footnote))
                    .foregroundStyle(.secondary)
            }
        }
    }
}

struct SafetyNote: View {
    var body: some View {
        Label(
            "Always check a circuit is dead with a voltage tester before touching wires.",
            systemImage: "exclamationmark.triangle"
        )
        .font(.fio(.footnote))
        .foregroundStyle(.secondary)
    }
}
