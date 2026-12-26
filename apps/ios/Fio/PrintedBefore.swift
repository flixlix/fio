import FioKit
import SwiftUI

struct PrintedBefore: View {
    let site: Site

    @Environment(AppModel.self) private var model

    var body: some View {
        if let record = model.printRecord(for: site.id), site.version > record.version {
            Section {
                Label {
                    VStack(alignment: .leading, spacing: 2) {
                        Text("\(plural(site.version - record.version, "change")) since you printed")
                            .font(.fio(.body, .semibold))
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
    }
}
