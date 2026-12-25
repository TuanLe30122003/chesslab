import CoreGraphics
import Foundation
import ImageIO

struct BoardFinder {
    static let longest = 900
    static let smallestSquare = 14.0
    static let squareStep = 0.25
    static let places = 5
    static let edgeCap: Float = 60
    static let corner = 0.08
    static let leastContrast: Float = 14
    static let same: Float = 0.3
    static let leastMatching = 50

    private let width: Int
    private let height: Int
    private let pixels: [UInt8]

    init?(data: Data) {
        guard
            let source = CGImageSourceCreateWithData(data as CFData, nil),
            let image = CGImageSourceCreateThumbnailAtIndex(
                source,
                0,
                [
                    kCGImageSourceCreateThumbnailFromImageAlways: true,
                    kCGImageSourceCreateThumbnailWithTransform: true,
                    kCGImageSourceThumbnailMaxPixelSize: Self.longest,
                ] as CFDictionary
            )
        else { return nil }
        let (width, height) = (image.width, image.height)
        var pixels = [UInt8](repeating: 0, count: width * height * 4)
        let drawn = pixels.withUnsafeMutableBytes { buffer in
            guard
                let context = CGContext(
                    data: buffer.baseAddress,
                    width: width,
                    height: height,
                    bitsPerComponent: 8,
                    bytesPerRow: width * 4,
                    space: CGColorSpace(name: CGColorSpace.sRGB)!,
                    bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue
                )
            else { return false }
            context.draw(image, in: CGRect(x: 0, y: 0, width: width, height: height))
            return true
        }
        guard drawn else { return nil }
        self.width = width
        self.height = height
        self.pixels = pixels
    }

    func hasBoard() -> Bool {
        let (columns, rows) = edges()
        let largest = Double(min(width, height)) / 8 + Self.squareStep
        for square in stride(from: Self.smallestSquare, through: largest, by: Self.squareStep) {
            let across = starts(columns, square)
            let down = starts(rows, square)
            for left in across {
                for top in down where isBoard(left: left, top: top, square: square) {
                    return true
                }
            }
        }
        return false
    }

    private func edges() -> ([Float], [Float]) {
        var bright = [Float](repeating: 0, count: width * height)
        for index in bright.indices {
            bright[index] =
                0.299 * Float(pixels[index * 4])
                + 0.587 * Float(pixels[index * 4 + 1])
                + 0.114 * Float(pixels[index * 4 + 2])
        }
        var columns = [Float](repeating: 0, count: width)
        var rows = [Float](repeating: 0, count: height)
        for y in 0..<height {
            for x in 0..<width {
                let at = y * width + x
                if x > 0 { columns[x] += min(Self.edgeCap, abs(bright[at] - bright[at - 1])) }
                if y > 0 { rows[y] += min(Self.edgeCap, abs(bright[at] - bright[at - width])) }
            }
        }
        return (widened(columns), widened(rows))
    }

    private func widened(_ profile: [Float]) -> [Float] {
        profile.indices.map { index in
            profile[max(0, index - 1)...min(profile.count - 1, index + 1)].max()!
        }
    }

    private func starts(_ profile: [Float], _ square: Double) -> [Double] {
        var found: [(at: Double, score: Float)] = []
        for at in stride(from: -1.0, through: Double(profile.count) - 8 * square + 1, by: 1) {
            var score: Float = 0
            for line in 1..<8 {
                let index = Int((at + Double(line) * square).rounded())
                if profile.indices.contains(index) { score += profile[index] }
            }
            if let near = found.firstIndex(where: { abs($0.at - at) < 3 }) {
                if found[near].score < score { found[near] = (at, score) }
            } else if found.count < Self.places || score > found.last!.score {
                found.append((at, score))
            } else {
                continue
            }
            found.sort { $0.score > $1.score }
            if found.count > Self.places { found.removeLast() }
        }
        return found.map(\.at)
    }

    private func isBoard(left: Double, top: Double, square: Double) -> Bool {
        let near = Self.corner
        let far = 1 - Self.corner
        let grounds = (0..<64).map { index in
            Self.middle(
                [(near, near), (far, near), (near, far), (far, far)].map { u, v in
                    color(
                        left + (Double(index % 8) + u) * square,
                        top + (Double(index / 8) + v) * square
                    )
                }
            )
        }
        let isLight = { (index: Int) in (index / 8 + index) % 2 == 0 }
        let light = Self.middle(grounds.indices.filter(isLight).map { grounds[$0] })
        let dark = Self.middle(grounds.indices.filter { !isLight($0) }.map { grounds[$0] })
        let contrast = Self.distance(light, dark)
        guard contrast >= Self.leastContrast else { return false }
        let matching = grounds.indices.count { index in
            Self.distance(grounds[index], isLight(index) ? light : dark) < Self.same * contrast
        }
        return matching >= Self.leastMatching
    }

    private func color(_ x: Double, _ y: Double) -> SIMD3<Float> {
        let u = min(width - 1, max(0, Int(x.rounded(.down))))
        let v = min(height - 1, max(0, Int(y.rounded(.down))))
        let at = (v * width + u) * 4
        return SIMD3(Float(pixels[at]), Float(pixels[at + 1]), Float(pixels[at + 2]))
    }

    private static func middle(_ colors: [SIMD3<Float>]) -> SIMD3<Float> {
        var result = SIMD3<Float>()
        for channel in 0..<3 {
            let sorted = colors.map { $0[channel] }.sorted()
            let half = sorted.count / 2
            result[channel] =
                sorted.count.isMultiple(of: 2) ? (sorted[half - 1] + sorted[half]) / 2 : sorted[half]
        }
        return result
    }

    private static func distance(_ a: SIMD3<Float>, _ b: SIMD3<Float>) -> Float {
        let gap = a - b
        return ((gap * gap).sum() / 3).squareRoot()
    }
}
