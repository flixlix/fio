import SwiftUI
import UIKit

enum FioWeight {
    case regular
    case medium
    case semibold

    func postScriptName(mono: Bool) -> String {
        switch (self, mono) {
        case (.regular, false): "Geist-Regular"
        case (.medium, false): "Geist-Medium"
        case (.semibold, false): "Geist-SemiBold"
        case (.regular, true), (.medium, true): "GeistMono-Regular"
        case (.semibold, true): "GeistMono-SemiBold"
        }
    }

    var systemWeight: UIFont.Weight {
        switch self {
        case .regular: .regular
        case .medium: .medium
        case .semibold: .semibold
        }
    }
}

extension Font.TextStyle {
    var defaultSize: CGFloat {
        switch self {
        case .largeTitle: 34
        case .title: 28
        case .title2: 22
        case .title3: 20
        case .headline: 17
        case .body: 17
        case .callout: 16
        case .subheadline: 15
        case .footnote: 13
        case .caption: 12
        case .caption2: 11
        @unknown default: 17
        }
    }

    var uiTextStyle: UIFont.TextStyle {
        switch self {
        case .largeTitle: .largeTitle
        case .title: .title1
        case .title2: .title2
        case .title3: .title3
        case .headline: .headline
        case .body: .body
        case .callout: .callout
        case .subheadline: .subheadline
        case .footnote: .footnote
        case .caption: .caption1
        case .caption2: .caption2
        @unknown default: .body
        }
    }
}

extension Font.TextStyle {
    var tracking: CGFloat {
        switch self {
        case .largeTitle: -0.7
        case .title: -0.5
        case .title2: -0.35
        case .title3: -0.2
        case .caption, .caption2: 0.1
        default: 0
        }
    }
}

extension View {
    func fioHeading(_ style: Font.TextStyle, _ weight: FioWeight = .semibold) -> some View {
        font(.fio(style, weight)).tracking(style.tracking)
    }
}

extension Font {
    static func fio(_ style: Font.TextStyle, _ weight: FioWeight = .regular, mono: Bool = false) -> Font {
        .custom(weight.postScriptName(mono: mono), size: style.defaultSize, relativeTo: style)
    }
}

extension UIFont {
    static func fio(
        _ style: Font.TextStyle, _ weight: FioWeight = .regular, maximum: CGFloat = .infinity
    ) -> UIFont {
        let base =
            UIFont(name: weight.postScriptName(mono: false), size: style.defaultSize)
            ?? .systemFont(ofSize: style.defaultSize, weight: weight.systemWeight)
        return UIFontMetrics(forTextStyle: style.uiTextStyle).scaledFont(for: base, maximumPointSize: maximum)
    }
}

enum FioAppearance {
    @MainActor
    static func apply() {
        let navigation = UINavigationBarAppearance()
        navigation.configureWithDefaultBackground()
        navigation.largeTitleTextAttributes = [.font: UIFont.fio(.largeTitle, .semibold), .kern: -0.7]
        navigation.titleTextAttributes = [.font: UIFont.fio(.headline, .semibold)]
        let button = UIBarButtonItemAppearance()
        button.normal.titleTextAttributes = [.font: UIFont.fio(.body, .medium)]
        navigation.buttonAppearance = button
        navigation.doneButtonAppearance = button
        UINavigationBar.appearance().standardAppearance = navigation
        UINavigationBar.appearance().scrollEdgeAppearance = navigation
        UINavigationBar.appearance().compactAppearance = navigation

        let tabFont = UIFont(name: FioWeight.medium.postScriptName(mono: false), size: 11)
        let tabLabel = [NSAttributedString.Key.font: tabFont ?? .systemFont(ofSize: 11, weight: .medium)]
        let tabItem = UITabBarItemAppearance()
        tabItem.normal.titleTextAttributes = tabLabel
        tabItem.selected.titleTextAttributes = tabLabel
        let tabBar = UITabBarAppearance()
        tabBar.configureWithDefaultBackground()
        tabBar.stackedLayoutAppearance = tabItem
        tabBar.inlineLayoutAppearance = tabItem
        tabBar.compactInlineLayoutAppearance = tabItem
        UITabBar.appearance().standardAppearance = tabBar
        UITabBar.appearance().scrollEdgeAppearance = tabBar

        let segment = UIFont.fio(.subheadline, .medium, maximum: 19)
        UISegmentedControl.appearance().setTitleTextAttributes([.font: segment], for: .normal)
    }
}
