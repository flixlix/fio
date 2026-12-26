import FioKit
import PhotosUI
import SwiftUI
import UIKit

struct CameraView: UIViewControllerRepresentable {
    let onPhoto: (UIImage) -> Void

    @Environment(\.dismiss) private var dismiss

    static var isAvailable: Bool { UIImagePickerController.isSourceTypeAvailable(.camera) }

    func makeUIViewController(context: Context) -> UIImagePickerController {
        let picker = UIImagePickerController()
        picker.sourceType = .camera
        picker.delegate = context.coordinator
        return picker
    }

    func updateUIViewController(_ picker: UIImagePickerController, context: Context) {}

    func makeCoordinator() -> Coordinator { Coordinator(self) }

    final class Coordinator: NSObject, UIImagePickerControllerDelegate, UINavigationControllerDelegate {
        private let camera: CameraView

        init(_ camera: CameraView) {
            self.camera = camera
        }

        func imagePickerController(
            _ picker: UIImagePickerController,
            didFinishPickingMediaWithInfo info: [UIImagePickerController.InfoKey: Any]
        ) {
            if let photo = info[.originalImage] as? UIImage { camera.onPhoto(photo) }
            camera.dismiss()
        }

        func imagePickerControllerDidCancel(_ picker: UIImagePickerController) {
            camera.dismiss()
        }
    }
}

struct PhotoSourceButtons: View {
    let onPhoto: (UIImage) -> Void

    @State private var showsCamera = false
    @State private var picked: PhotosPickerItem?

    var body: some View {
        Group {
            PrimaryButton("Take a photo") {
                guard let path = Bundle.main.path(forResource: "persona-panel", ofType: "jpg"),
                    let photo = UIImage(contentsOfFile: path)
                else { return }
                onPhoto(photo)
            }
            PhotosPicker(selection: $picked, matching: .images) {
                Text("Choose a photo").font(.fio(.body, .medium)).frame(maxWidth: .infinity, minHeight: 44)
            }
        }
        .fullScreenCover(isPresented: $showsCamera) {
            CameraView(onPhoto: onPhoto).ignoresSafeArea()
        }
        .onChange(of: picked) { _, item in
            guard let item else { return }
            picked = nil
            Task {
                guard let data = try? await item.loadTransferable(type: Data.self),
                    let photo = UIImage(data: data)
                else { return }
                onPhoto(photo)
            }
        }
    }
}

extension UIImage {
    private static let photoQuality: CGFloat = 0.85

    func fittedForReading() -> UIImage {
        let fitted = PanelPhoto.fittedSize(width: Int(size.width * scale), height: Int(size.height * scale))
        let target = CGSize(width: fitted.width, height: fitted.height)
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        format.opaque = true
        return UIGraphicsImageRenderer(size: target, format: format).image { _ in
            draw(in: CGRect(origin: .zero, size: target))
        }
    }

    var panelPhoto: PanelPhoto? {
        jpegData(compressionQuality: Self.photoQuality).map {
            PanelPhoto(width: Int(size.width), height: Int(size.height), data: $0)
        }
    }
}
