import FioKit
import SwiftUI

struct SitesView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss

    @State private var renaming: SiteSummary?
    @State private var name = ""
    @State private var deleting: SiteSummary?

    var body: some View {
        NavigationStack {
            List {
                Section {
                    ForEach(model.sites) { site in
                        row(site)
                    }
                } footer: {
                    if let problem = model.siteProblem {
                        Label(problem, systemImage: "exclamationmark.circle")
                            .foregroundStyle(.primary)
                    } else {
                        Text("Swipe a site to rename or delete it.")
                    }
                }
            }
            .navigationTitle("Sites")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("Done") { dismiss() }
                }
            }
            .alert("Rename site", isPresented: shown($renaming)) {
                TextField("Name", text: $name)
                Button("Save") { saveName() }
                    .disabled(name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                Button("Cancel", role: .cancel) {}
            }
            .confirmationDialog(
                "Delete \(deleting?.name ?? "site")?",
                isPresented: shown($deleting),
                titleVisibility: .visible,
                presenting: deleting
            ) { site in
                Button("Delete \(site.name)", role: .destructive) {
                    Task { await model.delete(site: site.id) }
                }
            } message: { _ in
                Text("Its panels, rooms, things and ports are deleted with it. You can’t undo this.")
            }
        }
        .onAppear { model.siteProblem = nil }
    }

    private func row(_ site: SiteSummary) -> some View {
        Button {
            Task {
                await model.select(site: site.id)
                dismiss()
            }
        } label: {
            HStack {
                VStack(alignment: .leading, spacing: 2) {
                    Text(site.name).font(.fio(.body, .medium))
                    if let changed = changed(site) {
                        Text("Changed \(changed)").font(.fio(.footnote)).foregroundStyle(.secondary)
                    }
                }
                Spacer()
                if site.id == model.siteID {
                    Image(systemName: "checkmark")
                        .foregroundStyle(Color.fioAccent)
                        .accessibilityLabel("Open now")
                }
            }
            .contentShape(Rectangle())
        }
        .foregroundStyle(.primary)
        .swipeActions {
            Button("Delete", systemImage: "trash", role: .destructive) { deleting = site }
            Button("Rename", systemImage: "pencil") { startRename(site) }
        }
        .contextMenu {
            Button("Rename", systemImage: "pencil") { startRename(site) }
            Button("Delete", systemImage: "trash", role: .destructive) { deleting = site }
        }
    }

    private func startRename(_ site: SiteSummary) {
        name = site.name
        renaming = site
    }

    private func saveName() {
        guard let site = renaming else { return }
        let newName = name
        Task { await model.rename(site: site.id, to: newName) }
    }

    private func changed(_ site: SiteSummary) -> String? {
        let precise = Date.ISO8601FormatStyle(includingFractionalSeconds: true)
        guard let date = (try? precise.parse(site.updatedAt)) ?? (try? Date.ISO8601FormatStyle().parse(site.updatedAt))
        else { return nil }
        return date.formatted(.relative(presentation: .named))
    }

    private func shown(_ item: Binding<SiteSummary?>) -> Binding<Bool> {
        Binding(get: { item.wrappedValue != nil }, set: { if !$0 { item.wrappedValue = nil } })
    }
}
