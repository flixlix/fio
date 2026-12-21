import FioKit
import SwiftUI

struct FindView: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        @Bindable var model = model
        SiteContent { index in
            List {
                if model.query.trimmingCharacters(in: .whitespaces).isEmpty {
                    start(index)
                } else {
                    SearchAnswers(need: .job, query: model.query, index: index)
                }
            }
            .listStyle(.insetGrouped)
        }
        .navigationTitle(model.usesSingleStack ? (model.index?.site.name ?? "fio") : "Find")
        .searchable(
            text: $model.query, placement: .navigationBarDrawer(displayMode: .always),
            prompt: "Light, socket, room or switch"
        )
        .autocorrectionDisabled()
        .textInputAutocapitalization(.never)
    }

    @ViewBuilder
    private func start(_ index: SiteIndex) -> some View {
        if model.usesSingleStack {
            Section {
                Label("Shared with you · read only", systemImage: "eye")
                    .font(.fio(.subheadline))
                    .foregroundStyle(.secondary)
                    .listRowBackground(Color.clear)
                    .listRowInsets(EdgeInsets(top: 0, leading: 4, bottom: 0, trailing: 4))
            }
        }
        Section {
            ForEach(Need.order, id: \.self) { need in
                NavigationLink(value: Route.need(need)) { NeedCard(need: need) }
            }
        } header: {
            Text("What do you need?")
        }

        let rooms = index.roomsInUse.filter { index.contents(ofRoom: $0.id)?.breakers.isEmpty == false }
        if !rooms.isEmpty {
            Section {
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 8) {
                        ForEach(rooms) { room in
                            NavigationLink(value: Route.things(.job, roomID: room.id)) {
                                Text(room.name)
                                    .font(.fio(.subheadline, .medium))
                                    .padding(.horizontal, 14)
                                    .padding(.vertical, 8)
                                    .background(Color(.tertiarySystemFill), in: Capsule())
                            }
                            .buttonStyle(.plain)
                        }
                    }
                    .padding(.vertical, 4)
                }
                .listRowInsets(EdgeInsets(top: 4, leading: 16, bottom: 4, trailing: 16))
            } header: {
                Text("Or go to a room")
            }
        }

        Section {
            SafetyNote()
        }
    }
}

struct SiteContent<Content: View>: View {
    @Environment(AppModel.self) private var model
    @ViewBuilder var content: (SiteIndex) -> Content

    var body: some View {
        if let index = model.index {
            content(index)
        } else if let error = model.loadError {
            ContentUnavailableView(
                "Couldn't load this site", systemImage: "exclamationmark.triangle", description: Text(error))
        } else {
            ProgressView()
        }
    }
}
