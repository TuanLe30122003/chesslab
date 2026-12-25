import ActivityKit
import Foundation
import Testing
@testable import ChessLab

@MainActor
@Suite(.serialized)
struct GameCardTests {
    private let file = FileManager.default.temporaryDirectory.appending(path: "\(UUID().uuidString).json")

    private var shown: GameAttributes.ContentState? {
        Activity<GameAttributes>.activities.first { $0.activityState == .active }?.content.state
    }

    private func waitUntil(_ condition: () -> Bool) async throws {
        for _ in 0..<50 where !condition() {
            try await Task.sleep(for: .milliseconds(100))
        }
        #expect(condition())
    }

    @Test func pinsStepsAndUnpins() async throws {
        let card = GameCardController(file: file)
        var heard: [CardState] = []
        card.onChange = { heard.append($0) }
        try await card.pin(sampleGame())
        try await waitUntil { shown?.position.move == "1. e4" }
        #expect(card.state == CardState(pinned: true, ply: 1))

        await card.step(-1)
        try await waitUntil { shown?.ply == 0 }
        #expect(card.unseenPly == 0)
        #expect(heard == [CardState(pinned: true, ply: 0)])
        await card.step(-1)
        #expect(heard.count == 1)

        await card.unpin()
        try await waitUntil { shown == nil }
        #expect(card.state == CardState(pinned: false))
        #expect(!FileManager.default.fileExists(atPath: file.path()))
    }

    @Test func aStepSurvivesARestartAndALateUpdate() async throws {
        let before = GameCardController(file: file)
        try await before.pin(sampleGame())
        let after = GameCardController(file: file)
        await after.step(-1)
        #expect(after.state == CardState(pinned: true, ply: 0))

        await after.update(try sampleGame())
        #expect(after.state.ply == 0)
        after.markSeen()
        await after.update(try sampleGame())
        #expect(after.state.ply == 1)
        await after.unpin()
        try await waitUntil { shown == nil }
    }

    @Test func readingNewPicturesMovesTheCardOn() async throws {
        let card = GameCardController(file: file)
        try await card.pin(try sampleGame().at(ply: 0))
        card.onRefresh = {
            try? await self.waitUntil { self.shown?.note == "Đang đọc ảnh…" }
            await card.update(try! sampleGame())
            return .read
        }
        await card.refresh()
        try await waitUntil { shown?.ply == 1 && shown?.note == nil }
        #expect(shown?.position.best == "1... e5")

        card.onRefresh = { .none }
        await card.refresh()
        try await waitUntil { shown?.note == "Chưa có ảnh mới" }
        #expect(shown?.ply == 1)

        await card.update(try sampleGame().at(ply: 0))
        try await waitUntil { shown?.ply == 0 && shown?.note == nil }
        await card.unpin()
        try await waitUntil { shown == nil }
    }

    @Test func givesUpWhenReadingTakesTooLong() async {
        let slow = await SiteController.within(.milliseconds(50)) {
            try? await Task.sleep(for: .seconds(2))
            return .read
        }
        #expect(slow == .failed)
        let quick = await SiteController.within(.seconds(2)) { .read }
        #expect(quick == .read)
    }

    @Test func ignoresUpdatesWhenNothingIsPinned() async throws {
        let card = GameCardController(file: file)
        await card.update(try sampleGame())
        await card.step(1)
        #expect(card.state == CardState(pinned: false))
        #expect(!FileManager.default.fileExists(atPath: file.path()))
    }
}
