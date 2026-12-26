import Foundation

public struct PanelPhoto: Encodable, Hashable, Sendable {
    public var width: Int
    public var height: Int
    public var data: Data

    private static let block = 28
    private static let longestEdge = 2576
    private static let mostBlocks = 4784

    public init(width: Int, height: Int, data: Data) {
        self.width = width
        self.height = height
        self.data = data
    }

    public static func fits(width: Int, height: Int) -> Bool {
        let across = (width + block - 1) / block
        let down = (height + block - 1) / block
        return max(across, down) * block <= longestEdge && across * down <= mostBlocks
    }

    public static func fittedSize(width: Int, height: Int) -> (width: Int, height: Int) {
        let longest = max(width, height, 1)
        for edge in stride(from: longest, to: 0, by: -1) {
            let scale = Double(edge) / Double(longest)
            let size = (
                width: max(1, Int((Double(width) * scale).rounded())),
                height: max(1, Int((Double(height) * scale).rounded()))
            )
            if fits(width: size.width, height: size.height) { return size }
        }
        return (1, 1)
    }
}
