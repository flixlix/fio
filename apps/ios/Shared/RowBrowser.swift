import FioKit
import SwiftUI

struct RowBrowser: View {
    let site: Site
    let onPick: (Switch) -> Void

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
                let switches = panel.switches.filter { $0.row == row }
                if switches.isEmpty {
                    Text("Nothing in this row yet.").font(.fio(.callout)).foregroundStyle(.secondary)
                } else {
                    VStack(spacing: 0) {
                        ForEach(switches) { sw in
                            Button {
                                onPick(sw)
                            } label: {
                                HStack(spacing: 12) {
                                    CodeBadge(sw: sw, size: .small)
                                    VStack(alignment: .leading, spacing: 1) {
                                        Text(rowTitle(sw)).foregroundStyle(.primary).lineLimit(1)
                                        Text(Position.capitalized(Position.words(sw, in: panel)))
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
                            if sw.id != switches.last?.id {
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

    private func rowTitle(_ sw: Switch) -> String {
        switch sw.type {
        case .breaker:
            let feeds = Lookup.feeds(sw)
            return feeds.isEmpty ? "Nothing recorded yet" : feeds
        case .rcd: return sw.label.isEmpty ? "RCD" : sw.label
        case .main: return sw.label.isEmpty ? "Main switch" : sw.label
        case .other: return sw.label.isEmpty ? sw.type.title : sw.label
        }
    }
}
