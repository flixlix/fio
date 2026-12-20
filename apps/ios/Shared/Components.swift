import FioKit
import SwiftUI
import UIKit

typealias Port = FioKit.Port

extension Color {
    init(light: UInt32, dark: UInt32) {
        self.init(uiColor: UIColor { traits in
            let hex = traits.userInterfaceStyle == .dark ? dark : light
            return UIColor(
                red: CGFloat((hex >> 16) & 0xFF) / 255,
                green: CGFloat((hex >> 8) & 0xFF) / 255,
                blue: CGFloat(hex & 0xFF) / 255,
                alpha: 1
            )
        })
    }

    static let fioBreaker = Color(light: 0xD9480F, dark: 0xFF8A4C)
    static let fioBreakerInk = Color(light: 0xFFFFFF, dark: 0x1A0D05)
    static let fioBreakerSoft = Color(light: 0xFFF1E8, dark: 0x3A2216)
    static let fioRCD = Color(light: 0x2F5EA8, dark: 0x7AA2E3)
    static let fioNet = Color(light: 0x1F3B66, dark: 0x8FB3EA)
    static let fioNetInk = Color(light: 0xFFFFFF, dark: 0x0C1626)
    static let fioNetSoft = Color(light: 0xE9F0FB, dark: 0x18243A)
    static let fioMain = Color(light: 0xC92A2A, dark: 0xE05555)
    static let fioAccent = Color(light: 0x432DD7, dark: 0x7C86FF)
    static let fioPatchPanel = Color(light: 0x2A2A2A, dark: 0x0D0D0D)
    static let fioPortFace = Color(light: 0x1C1C1C, dark: 0x1A1A1A)
    static let fioPortHole = Color(light: 0x0A0A0A, dark: 0x050505)
    static let fioPortEdge = Color(light: 0x555555, dark: 0x4A4A4A)
    static let fioPortLabel = Color(light: 0x999999, dark: 0x8A8A8A)
    static let fioPortLabelActive = Color(light: 0xFFFFFF, dark: 0xFFFFFF)
    static let fioOff = Color(light: 0xF2A900, dark: 0xFFC23D)
    static let fioNetLED = Color(light: 0x34C759, dark: 0x30D158)
    static let fioEnclosure = Color(light: 0xE6E6EB, dark: 0x1F1F22)
    static let fioRail = Color(light: 0xC9CACF, dark: 0x3A3A3F)
    static let fioModuleFace = Color(light: 0xFFFFFF, dark: 0x3A3A3C)
    static let fioLeverSlot = Color(light: 0xE4E4E9, dark: 0x232326)
    static let fioLever = Color(light: 0x3A3A3F, dark: 0xD1D1D6)
    static let fioOffInk = Color(light: 0x1A1300, dark: 0x1A1300)
}

extension PointKind {
    static let choices: [PointKind] = [.socket, .light, .appliance]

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

extension EntryKind {
    var symbol: String {
        switch self {
        case .light: "lightbulb"
        case .socket: "poweroutlet.type.f"
        case .appliance: "powerplug"
        case .data: "network"
        }
    }
}

extension ModuleType {
    var title: String {
        switch self {
        case .breaker: "Breaker"
        case .rcd: "RCD"
        case .main: "Main switch"
        case .other: "Other"
        }
    }

    var shortTitle: String {
        switch self {
        case .breaker: "Breaker"
        case .rcd: "RCD"
        case .main: "Main"
        case .other: "Other"
        }
    }
}

func plural(_ count: Int, _ word: String) -> String {
    "\(count) \(word)\(count == 1 ? "" : "s")"
}

extension SiteIndex {
    func title(of module: Module) -> String {
        if !module.label.isEmpty { return module.label }
        return module.type == .breaker ? "Breaker \(module.code)" : module.code
    }

    func meta(of module: Module) -> String {
        var parts: [String] = []
        if !module.rating.isEmpty { parts.append(module.rating) }
        parts.append(location(of: module))
        if let rcd = rcd(protecting: module) { parts.append("on \(rcd.code)") }
        return parts.joined(separator: " · ")
    }

    func range(of rcd: Module) -> String {
        let codes = breakers(protectedBy: rcd).map(\.code)
        switch codes.count {
        case 0: return "its circuits"
        case 1, 2: return codes.joined(separator: " and ")
        default: return "\(codes.first!)–\(codes.last!)"
        }
    }

    func title(ofPort n: Int, cabinetID: String) -> String {
        let port = port(cabinetID: cabinetID, n: n)
        let parts = [roomName(port?.roomId), port?.jack].compactMap { $0 }.filter { !$0.isEmpty }
        return parts.isEmpty ? "Port \(n)" : parts.joined(separator: " · ")
    }

    func portLabel(_ n: Int, cabinetID: String) -> String {
        guard site.cabinets.count > 1, let cabinet = cabinet(id: cabinetID) else { return "Port \(n)" }
        return "\(cabinet.name), port \(n)"
    }
}

extension Port {
    var deviceText: String { device.isEmpty ? "Not in use" : device }
}

struct CodeBadge: View {
    enum Style {
        case breaker, rcd, port, neutral
    }

    enum Size {
        case small, regular, large
    }

    let text: String
    let style: Style
    var size: Size = .regular

    init(_ text: String, style: Style, size: Size = .regular) {
        self.text = text
        self.style = style
        self.size = size
    }

    init(module: Module, size: Size = .regular) {
        let style: Style = switch module.type {
        case .breaker: .breaker
        case .rcd: .rcd
        case .main, .other: .neutral
        }
        self.init(module.code, style: style, size: size)
    }

    init(port n: Int, size: Size = .regular) {
        self.init("P\(n)", style: .port, size: size)
    }

    var body: some View {
        Text(text)
            .font(font)
            .monospacedDigit()
            .lineLimit(1)
            .padding(.horizontal, size == .small ? 7 : 10)
            .frame(minWidth: minWidth, minHeight: height)
            .foregroundStyle(foreground)
            .background(background, in: RoundedRectangle(cornerRadius: size == .large ? 14 : 8, style: .continuous))
            .accessibilityLabel(accessibilityText)
    }

    private var font: Font {
        switch size {
        case .small: .fio(.subheadline, .semibold, mono: true)
        case .regular: .fio(.body, .semibold, mono: true)
        case .large: .fio(.title2, .semibold, mono: true)
        }
    }

    private var minWidth: CGFloat {
        switch size {
        case .small: 40
        case .regular: 46
        case .large: 64
        }
    }

    private var height: CGFloat {
        switch size {
        case .small: 28
        case .regular: 34
        case .large: 58
        }
    }

    private var foreground: Color {
        switch style {
        case .breaker: .fioBreakerInk
        case .rcd: .white
        case .port: .fioNetInk
        case .neutral: .primary
        }
    }

    private var background: Color {
        switch style {
        case .breaker: .fioBreaker
        case .rcd: .fioRCD
        case .port: .fioNet
        case .neutral: Color(.tertiarySystemFill)
        }
    }

    private var accessibilityText: String {
        style == .port ? "Port \(text.dropFirst())" : text
    }
}

struct Callout: View {
    enum Tone {
        case power, network
    }

    let text: String
    var tone: Tone = .power

    var body: some View {
        Text(text)
            .font(.fio(.callout))
            .frame(maxWidth: .infinity, alignment: .leading)
            .padding(14)
            .background(tone == .power ? Color.fioBreakerSoft : Color.fioNetSoft, in: RoundedRectangle(cornerRadius: 14, style: .continuous))
    }
}

struct DetailHeader: View {
    let badge: CodeBadge
    let title: String
    let subtitle: String

    var body: some View {
        HStack(spacing: 14) {
            badge
            VStack(alignment: .leading, spacing: 2) {
                Text(title).font(.fio(.title2, .semibold))
                Text(subtitle).font(.fio(.subheadline)).foregroundStyle(.secondary)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
    }
}

struct PointLabel: View {
    let room: String?
    let name: String
    let symbol: String
    var emphasized = false

    var body: some View {
        Label {
            Text([room, name].compactMap { $0?.isEmpty == false ? $0 : nil }.joined(separator: " · "))
                .font(emphasized ? Font.fio(.body, .medium) : nil)
        } icon: {
            Image(systemName: symbol)
                .foregroundStyle(emphasized ? Color.fioBreaker : Color.secondary)
        }
    }
}

struct ModuleRow: View {
    let module: Module
    let index: SiteIndex

    var body: some View {
        HStack(spacing: 12) {
            CodeBadge(module: module, size: .small)
            VStack(alignment: .leading, spacing: 1) {
                Text(index.title(of: module))
                Text(subtitle).font(.fio(.footnote)).foregroundStyle(.secondary)
            }
            Spacer(minLength: 0)
            if module.type == .breaker {
                Text("\(module.points.count)").font(.fio(.subheadline)).monospacedDigit().foregroundStyle(.secondary)
            }
        }
    }

    private var subtitle: String {
        if module.type == .breaker { return "\(plural(module.points.count, "point")) · \(index.meta(of: module))" }
        return index.meta(of: module)
    }
}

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
        Label("Always check a circuit is dead with a voltage tester before touching wires.", systemImage: "exclamationmark.triangle")
            .font(.fio(.footnote))
            .foregroundStyle(.secondary)
    }
}
