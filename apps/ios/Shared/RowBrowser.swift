import FioKit
import SwiftUI

struct RowBrowser: View {
    let site: Site
    let onPick: (Module) -> Void

    @State private var panelID = ""
    @State private var row = 1

    private var panel: Panel? { site.panels.first { $0.id == panelID } ?? site.panels.first }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            if site.panels.count > 1 {
                Picker("Panel", selection: $panelID) {
                    ForEach(site.panels) { Text($0.name).tag($0.id) }
                }
                .pickerStyle(.segmented)
            }
            if let panel {
                RowStepper(row: $row, count: max(1, panel.rowCount))
                RowStrip(
                    panel: panel,
                    row: row,
                    onTap: onPick
                )
                let modules = panel.modules.filter { $0.row == row }
                if modules.isEmpty {
                    Text("Nothing in this row yet.").font(.fio(.callout)).foregroundStyle(.secondary)
                } else {
                    VStack(spacing: 0) {
                        ForEach(modules) { module in
                            Button {
                                onPick(module)
                            } label: {
                                HStack(spacing: 12) {
                                    CodeBadge(module: module, size: .small)
                                    VStack(alignment: .leading, spacing: 1) {
                                        Text(rowTitle(module)).foregroundStyle(.primary).lineLimit(1)
                                        Text(Position.capitalized(Position.words(module, in: panel)))
                                            .font(.fio(.footnote))
                                            .foregroundStyle(.secondary)
                                    }
                                    Spacer(minLength: 0)
                                    Image(systemName: "chevron.right").font(.footnote.weight(.semibold))
                                        .foregroundStyle(.tertiary)
                                }
                                .padding(.vertical, 10)
                                .padding(.horizontal, 14)
                                .contentShape(Rectangle())
                            }
                            .buttonStyle(.plain)
                            if module.id != modules.last?.id {
                                Divider().padding(.leading, 66)
                            }
                        }
                    }
                    .background(
                        Color(.secondarySystemGroupedBackground),
                        in: RoundedRectangle(cornerRadius: 14, style: .continuous))
                }
            }
        }
        .onAppear {
            if panelID.isEmpty { panelID = site.panels.first?.id ?? "" }
        }
        .onChange(of: panelID) { row = 1 }
    }

    private func rowTitle(_ module: Module) -> String {
        switch module.type {
        case .breaker:
            let feeds = Lookup.feeds(module)
            return feeds.isEmpty ? "Nothing recorded yet" : feeds
        case .rcd: return module.label.isEmpty ? "RCD" : module.label
        case .main: return module.label.isEmpty ? "Main switch" : module.label
        case .other: return module.label.isEmpty ? module.type.title : module.label
        }
    }
}
