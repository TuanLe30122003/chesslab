import CoreGraphics
import Foundation
import Testing
import UIKit

@testable import ChessLab

@Suite struct PictureTests {
    private func picture(_ size: CGSize, draw: (CGContext) -> Void) -> Data {
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        return UIGraphicsImageRenderer(size: size, format: format).pngData { context in
            UIColor(white: 0.15, alpha: 1).setFill()
            context.fill(CGRect(origin: .zero, size: size))
            draw(context.cgContext)
        }
    }

    private func tiles(_ context: CGContext, at corner: CGPoint, square: CGFloat, count: Int) {
        for row in 0..<count {
            for column in 0..<count {
                let light = (row + column).isMultiple(of: 2)
                context.setFillColor(
                    light
                        ? CGColor(red: 0.93, green: 0.93, blue: 0.82, alpha: 1)
                        : CGColor(red: 0.46, green: 0.59, blue: 0.34, alpha: 1)
                )
                context.fill(
                    CGRect(
                        x: corner.x + CGFloat(column) * square,
                        y: corner.y + CGFloat(row) * square,
                        width: square,
                        height: square
                    )
                )
            }
        }
    }

    @Test(arguments: [
        (CGSize(width: 1284, height: 2778), CGPoint(x: 0, y: 885), 160.5),
        (CGSize(width: 1179, height: 2556), CGPoint(x: 24, y: 700), 141.0),
        (CGSize(width: 2048, height: 1536), CGPoint(x: 90, y: 60), 170.0),
    ])
    func findsABoard(size: CGSize, corner: CGPoint, square: Double) throws {
        let data = picture(size) { tiles($0, at: corner, square: square, count: 8) }
        #expect(try #require(BoardFinder(data: data)).hasBoard())
    }

    @Test func passesOverOtherPictures() throws {
        let size = CGSize(width: 1284, height: 2778)
        let plain = picture(size) { _ in }
        let small = picture(size) { tiles($0, at: CGPoint(x: 100, y: 700), square: 200, count: 5) }
        #expect(try #require(BoardFinder(data: plain)).hasBoard() == false)
        #expect(try #require(BoardFinder(data: small)).hasBoard() == false)
        #expect(BoardFinder(data: Data("no picture".utf8)) == nil)
    }

    @Test func handsPicturesOverOnceAndInOrder() {
        let folder = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: folder) }
        let inbox = PictureInbox(folder: folder)
        #expect(inbox.isEmpty)
        #expect(inbox.take() == nil)
        inbox.put(Data([1]))
        inbox.put(Data([2]))
        #expect(PictureInbox(folder: folder).take() == Data([1]))
        #expect(inbox.take() == Data([2]))
        #expect(inbox.take() == nil)
    }

    @Test func keepsOnlyTheNewestPictures() {
        let folder = FileManager.default.temporaryDirectory.appending(path: UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: folder) }
        let inbox = PictureInbox(folder: folder)
        for number in 0..<UInt8(PictureInbox.limit + 5) { inbox.put(Data([number])) }
        #expect(inbox.take() == Data([5]))
    }

    @Test func looksBackOnlyAFewHours() {
        let now = Date()
        let earliest = now.addingTimeInterval(-ScreenshotWatch.longestWait)
        let recent = now.addingTimeInterval(-60)
        #expect(ScreenshotWatch.start(seen: nil, now: now) == earliest)
        #expect(ScreenshotWatch.start(seen: .distantPast, now: now) == earliest)
        #expect(ScreenshotWatch.start(seen: recent, now: now) == recent)
    }
}
