// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "FioKit",
    platforms: [.iOS(.v18), .macOS(.v15)],
    products: [
        .library(name: "FioKit", targets: ["FioKit"])
    ],
    targets: [
        .target(name: "FioKit"),
        .testTarget(name: "FioKitTests", dependencies: ["FioKit"]),
    ]
)
