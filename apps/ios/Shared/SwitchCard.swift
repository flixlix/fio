import FioKit
import SwiftUI

struct SwitchCard: View {
    let sw: Switch
    let index: SiteIndex
    let onOpen: () -> Void

    @Environment(AppModel.self) private var model
    @Environment(\.dynamicTypeSize) private var typeSize

    private var title: String { index.title(of: sw) }

    var body: some View {
        Button(action: onOpen) {
            VStack(alignment: .leading, spacing: 14) {
                HStack(spacing: 12) {
                    VStack(alignment: .leading, spacing: 3) {
                        Text(title).fioHeading(.title3)
                        Text(
                            title.contains(sw.code) ? index.location(of: sw) : "\(sw.code) · \(index.location(of: sw))"
                        )
                        .font(.fio(.subheadline))
                        .foregroundStyle(.secondary)
                    }
                    Spacer(minLength: 0)
                    Image(systemName: "chevron.right").font(.footnote.weight(.semibold)).foregroundStyle(.tertiary)
                }
                VStack(alignment: .leading, spacing: 8) {
                    line("Turns off", index.turnsOff(sw, tried: model.wasTried(sw)))
                    line("Feeds", Lookup.codes(index.switches(fedBy: sw)))
                    line("Fed by", index.feeder(of: sw).map(name) ?? "")
                }
            }
            .multilineTextAlignment(.leading)
            .padding(16)
            .frame(maxWidth: .infinity, alignment: .leading)
            .contentShape(Rectangle())
        }
        .buttonStyle(PressableStyle())
        .background(
            Color(.secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 22, style: .continuous)
        )
        .clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
        .accessibilityElement(children: .combine)
        .accessibilityAddTraits(.isButton)
    }

    @ViewBuilder
    private func line(_ title: String, _ text: String) -> some View {
        if !text.isEmpty {
            let layout =
                typeSize.isAccessibilitySize
                ? AnyLayout(VStackLayout(alignment: .leading, spacing: 2))
                : AnyLayout(HStackLayout(alignment: .firstTextBaseline, spacing: 12))
            layout {
                Text(title)
                    .foregroundStyle(.secondary)
                    .frame(width: typeSize.isAccessibilitySize ? nil : 76, alignment: .leading)
                Text(text)
            }
        }
    }

    private func name(_ feeder: Switch) -> String {
        let title = index.title(of: feeder)
        return title.contains(feeder.code) ? feeder.code : "\(feeder.code) \(title)"
    }
}
