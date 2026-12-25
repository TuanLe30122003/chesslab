import ActivityKit
import Foundation

struct CardState: Equatable, Sendable {
    var pinned: Bool
    var ply: Int?
}

enum CardError: LocalizedError {
    case disabled
    case invalidGame

    var errorDescription: String? {
        switch self {
        case .disabled: "Hãy bật Hoạt động trực tiếp cho ChessLab trong Cài đặt"
        case .invalidGame: "Không đọc được ván cờ"
        }
    }
}

@MainActor
final class GameCardController {
    static let shared = GameCardController(
        file: URL.applicationSupportDirectory.appending(path: "pinned-game.json")
    )

    var onChange: ((CardState) -> Void)?
    private(set) var unseenPly: Int?

    private let file: URL
    private var stored: PinnedGame?
    private var watcher: Task<Void, Never>?

    init(file: URL) {
        self.file = file
    }

    var game: PinnedGame? {
        if stored == nil, let data = try? Data(contentsOf: file) {
            stored = try? JSONDecoder().decode(PinnedGame.self, from: data)
        }
        return stored
    }

    private var activity: Activity<GameAttributes>? {
        Activity<GameAttributes>.activities.first {
            $0.activityState == .active || $0.activityState == .stale
        }
    }

    var state: CardState {
        guard activity != nil, let game else { return CardState(pinned: false) }
        return CardState(pinned: true, ply: game.ply)
    }

    func pin(_ game: PinnedGame) async throws {
        guard ActivityAuthorizationInfo().areActivitiesEnabled else { throw CardError.disabled }
        guard let content = GameAttributes.ContentState(game) else { throw CardError.invalidGame }
        watcher?.cancel()
        await Self.endAll()
        _ = try Activity.request(
            attributes: GameAttributes(),
            content: ActivityContent(state: content, staleDate: nil)
        )
        unseenPly = nil
        save(game)
        watchForDismissal()
    }

    func update(_ game: PinnedGame) async {
        guard activity != nil else { return }
        await show(unseenPly.map(game.at(ply:)) ?? game)
    }

    func unpin() async {
        watcher?.cancel()
        watcher = nil
        await Self.endAll()
        forget()
    }

    func step(_ offset: Int) async {
        guard let game else { return }
        let next = game.at(ply: game.ply + offset)
        guard next.ply != game.ply else { return }
        unseenPly = next.ply
        await show(next)
        onChange?(state)
    }

    func markSeen() {
        unseenPly = nil
    }

    func watchForDismissal() {
        watcher?.cancel()
        guard let activity else { return }
        watcher = Task { [weak self] in
            for await state in activity.activityStateUpdates where state == .dismissed || state == .ended {
                guard !Task.isCancelled else { return }
                self?.forget()
                self?.onChange?(CardState(pinned: false))
                return
            }
        }
    }

    private func show(_ game: PinnedGame) async {
        guard let content = GameAttributes.ContentState(game) else { return }
        save(game)
        await Self.updateAll(content)
    }

    private nonisolated static func updateAll(_ content: GameAttributes.ContentState) async {
        for activity in Activity<GameAttributes>.activities {
            await activity.update(ActivityContent(state: content, staleDate: nil))
        }
    }

    private nonisolated static func endAll() async {
        for activity in Activity<GameAttributes>.activities {
            await activity.end(nil, dismissalPolicy: .immediate)
        }
    }

    private func save(_ game: PinnedGame) {
        stored = game
        try? FileManager.default.createDirectory(
            at: file.deletingLastPathComponent(),
            withIntermediateDirectories: true
        )
        try? JSONEncoder().encode(game).write(to: file, options: .atomic)
    }

    private func forget() {
        stored = nil
        unseenPly = nil
        try? FileManager.default.removeItem(at: file)
    }
}
