import FioKit
import SwiftUI

struct RoomPicker: View {
    let site: Site
    let current: String?
    let onPick: (String?) -> Void
    let onAdd: (String) -> Void

    @Environment(\.dismiss) private var dismiss
    @State private var newRoom = ""

    private var rooms: [Room] { site.floors.flatMap(\.rooms) }

    var body: some View {
        NavigationStack {
            List {
                Section {
                    AddRoomField(
                        suggestions: site.roomNames, text: $newRoom, startsFocused: rooms.isEmpty, onPick: pickOrAdd)
                }
                ForEach(site.floors.filter { !$0.rooms.isEmpty }) { floor in
                    Section(site.floors.count > 1 ? floor.name : "Rooms") {
                        ForEach(floor.rooms) { room in
                            row(room.name, selected: room.id == current) { onPick(room.id) }
                        }
                    }
                }
                Section {
                    row("No room", selected: current == nil) { onPick(nil) }
                }
            }
            .navigationTitle("Room")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
            }
        }
    }

    private func pickOrAdd(_ name: String) {
        if let room = rooms.first(where: { Suggest.isExact(name, in: [$0.name]) }) {
            onPick(room.id)
        } else {
            onAdd(name)
        }
        dismiss()
    }

    private func row(_ title: String, selected: Bool, action: @escaping () -> Void) -> some View {
        Button {
            action()
            dismiss()
        } label: {
            HStack {
                Text(title)
                Spacer()
                if selected {
                    Image(systemName: "checkmark").foregroundStyle(Color.fioAccent)
                }
            }
        }
        .tint(.primary)
    }
}

struct KindPicker: View {
    @Binding var kind: ThingKind?
    @Environment(\.dynamicTypeSize) private var typeSize

    var body: some View {
        if typeSize.isAccessibilitySize {
            picker.pickerStyle(.inline).labelsHidden()
        } else {
            picker.pickerStyle(.segmented)
        }
    }

    private var picker: some View {
        Picker("It's a", selection: $kind) {
            ForEach(ThingKind.choices, id: \.self) { kind in
                Text(kind.title).tag(Optional(kind))
            }
        }
    }
}

struct ProgressHeader: View {
    let title: String
    let value: Double

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(title).font(.fio(.subheadline, .medium)).foregroundStyle(.secondary).monospacedDigit()
            ProgressView(value: min(1, max(0, value)))
                .tint(.primary)
        }
        .accessibilityElement(children: .combine)
    }
}

extension View {
    func flowBottomBar<Bar: View>(hidden: Bool = false, @ViewBuilder _ bar: () -> Bar) -> some View {
        safeAreaInset(edge: .bottom) {
            if !hidden {
                VStack(spacing: 8) { bar() }
                    .padding(.horizontal, 20)
                    .padding(.top, 12)
                    .padding(.bottom, 8)
                    .background(.bar)
            }
        }
    }
}

struct PrimaryButton: View {
    let title: String
    var tint: Color = .fioAccent
    var ink: Color = .fioAccentInk
    let action: () -> Void

    init(_ title: String, tint: Color = .fioAccent, ink: Color = .fioAccentInk, action: @escaping () -> Void) {
        self.title = title
        self.tint = tint
        self.ink = ink
        self.action = action
    }

    @Environment(\.isEnabled) private var isEnabled

    var body: some View {
        Button(action: action) {
            Text(title).font(.fio(.body, .semibold))
        }
        .buttonStyle(
            FilledButtonStyle(
                fill: isEnabled ? tint : Color(.systemGray5), ink: isEnabled ? ink : Color(.secondaryLabel)))
    }
}

private struct FilledButtonStyle: ButtonStyle {
    let fill: Color
    let ink: Color

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .foregroundStyle(ink)
            .multilineTextAlignment(.center)
            .padding(.horizontal, 16)
            .frame(maxWidth: .infinity, minHeight: 52)
            .background(fill, in: Capsule())
            .opacity(configuration.isPressed ? 0.8 : 1)
            .scaleEffect(configuration.isPressed ? 0.97 : 1)
            .animation(.fioPress, value: configuration.isPressed)
            .contentShape(Capsule())
    }
}

struct SecondaryButton: View {
    let title: String
    let action: () -> Void

    init(_ title: String, action: @escaping () -> Void) {
        self.title = title
        self.action = action
    }

    var body: some View {
        Button(action: action) {
            Text(title).font(.fio(.body, .medium))
        }
        .buttonStyle(FilledButtonStyle(fill: Color(.tertiarySystemFill), ink: .fioAccent))
    }
}
