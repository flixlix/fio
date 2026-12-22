import SwiftUI
import UIKit

struct LeadingTabBar: UIViewControllerRepresentable {
    func makeUIViewController(context: Context) -> Controller { Controller() }
    func updateUIViewController(_ controller: Controller, context: Context) {}

    final class Controller: UIViewController {
        private static let margin: CGFloat = 20

        override func viewIsAppearing(_ animated: Bool) {
            super.viewIsAppearing(animated)
            align()
        }

        override func viewDidLayoutSubviews() {
            super.viewDidLayoutSubviews()
            align()
        }

        private func align() {
            guard #available(iOS 26, *), let bar = tabBarController?.tabBar else { return }
            bar.layoutIfNeeded()
            let capsule = bar.subviews.first { $0.frame.width > 0 && $0.frame.width < bar.bounds.width }
            guard let capsule else { return }
            bar.layer.sublayerTransform = CATransform3DMakeTranslation(Self.margin - capsule.frame.minX, 0, 0)
        }
    }
}
