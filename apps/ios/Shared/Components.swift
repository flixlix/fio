import FioKit
import SwiftUI
import UIKit

extension Color {
    init(light: UInt32, dark: UInt32) {
        self.init(
            uiColor: UIColor { traits in
                let hex = traits.userInterfaceStyle == .dark ? dark : light
                return UIColor(
                    red: CGFloat((hex >> 16) & 0xFF) / 255,
                    green: CGFloat((hex >> 8) & 0xFF) / 255,
                    blue: CGFloat(hex & 0xFF) / 255,
                    alpha: 1
                )
            })
    }

    static let fioCell = Color(light: 0xFFFFFF, dark: 0x2C2C2E)
    static let fioAccent = Color(light: 0x0069A8, dark: 0x00BCFF)
    static let fioAccentInk = Color(light: 0xF0F9FF, dark: 0x052F4A)
    static let fioOff = Color(light: 0xF2A900, dark: 0xFFC23D)
}

extension ThingKind {
    static let choices: [ThingKind] = [.socket, .light, .appliance]

    var title: String {
        switch self {
        case .light: "Light"
        case .socket: "Socket"
        case .appliance: "Appliance"
        }
    }

    var symbol: String {
        switch self {
        case .light: "lightbulb"
        case .socket: "poweroutlet.type.f"
        case .appliance: "powerplug"
        }
    }
}

extension SwitchType {
    var title: String {
        switch self {
        case .breaker: "Breaker"
        case .rcd: "RCD"
        case .main: "Main switch"
        case .other: "Other"
        }
    }
}

extension SwitchType {
    var name: String { self == .rcd || self == .main ? title : "" }
}

func plural(_ count: Int, _ word: String) -> String {
    "\(count) \(count == 1 ? word : word + "s")"
}

extension SiteIndex {
    func title(of sw: Switch) -> String {
        if !sw.label.isEmpty { return sw.label }
        return sw.type == .breaker ? "Switch \(sw.code)" : sw.code
    }

    func summary(of sw: Switch) -> String {
        if sw.type == .main, sw.label.isEmpty, sw.things.isEmpty { return sw.type.title }
        return [feeds(sw), sw.type.name].first { !$0.isEmpty } ?? "Nothing recorded yet"
    }
}

struct CodeBadge: View {
    let code: String

    var body: some View {
        Text(code)
            .font(.fio(.subheadline, .semibold, mono: true))
            .monospacedDigit()
            .lineLimit(1)
            .padding(.horizontal, 7)
            .frame(minWidth: 40, minHeight: 28)
            .foregroundStyle(.primary)
            .background(Color(.tertiarySystemFill), in: RoundedRectangle(cornerRadius: 8, style: .continuous))
    }
}

struct ThingLabel: View {
    let name: String
    let symbol: String

    @Environment(\.dynamicTypeSize) private var typeSize

    var body: some View {
        if typeSize.isAccessibilitySize {
            Text(name)
        } else {
            Label {
                Text(name)
            } icon: {
                Image(systemName: symbol).foregroundStyle(.secondary)
            }
        }
    }
}
