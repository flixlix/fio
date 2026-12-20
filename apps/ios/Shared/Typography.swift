import SwiftUI
import UIKit

enum FioWeight {
    case regular
    case medium
    case bold

    var postScriptName: String {
        switch self {
        case .regular: "Satoshi-Regular"
        case .medium: "Satoshi-Medium"
        case .bold: "Satoshi-Bold"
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

extension Font {
    static func fio(_ style: Font.TextStyle, _ weight: FioWeight = .regular) -> Font {
        .custom(weight.postScriptName, size: style.defaultSize, relativeTo: style)
    }
}

extension UIFont {
    static func fio(_ style: Font.TextStyle, _ weight: FioWeight = .regular) -> UIFont {
        let base = UIFont(name: weight.postScriptName, size: style.defaultSize)
            ?? .systemFont(ofSize: style.defaultSize, weight: weight == .bold ? .bold : weight == .medium ? .medium : .regular)
        return UIFontMetrics(forTextStyle: style.uiTextStyle).scaledFont(for: base)
    }
}

enum FioAppearance {
    @MainActor
    static func apply() {
        let navigation = UINavigationBarAppearance()
        navigation.configureWithDefaultBackground()
        navigation.largeTitleTextAttributes = [.font: UIFont.fio(.largeTitle, .bold)]
        navigation.titleTextAttributes = [.font: UIFont.fio(.headline, .bold)]
        let button = UIBarButtonItemAppearance()
        button.normal.titleTextAttributes = [.font: UIFont.fio(.body, .medium)]
        navigation.buttonAppearance = button
        navigation.doneButtonAppearance = button
        UINavigationBar.appearance().standardAppearance = navigation
        UINavigationBar.appearance().scrollEdgeAppearance = navigation
        UINavigationBar.appearance().compactAppearance = navigation

        let tabItem = UITabBarItemAppearance()
        tabItem.normal.titleTextAttributes = [.font: UIFont.fio(.caption2, .medium)]
        tabItem.selected.titleTextAttributes = [.font: UIFont.fio(.caption2, .medium)]
        let tabBar = UITabBarAppearance()
        tabBar.configureWithDefaultBackground()
        tabBar.stackedLayoutAppearance = tabItem
        tabBar.inlineLayoutAppearance = tabItem
        tabBar.compactInlineLayoutAppearance = tabItem
        UITabBar.appearance().standardAppearance = tabBar
        UITabBar.appearance().scrollEdgeAppearance = tabBar

        UISegmentedControl.appearance().setTitleTextAttributes([.font: UIFont.fio(.subheadline, .medium)], for: .normal)
    }
}
