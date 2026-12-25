import ActivityKit

struct GameAttributes: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var position: PinnedPosition
        var flipped: Bool
        var ply: Int
        var lastPly: Int
        var takesPictures: Bool
        var note: String?
    }
}

extension GameAttributes.ContentState {
    init?(_ game: PinnedGame, note: String? = nil) {
        guard game.positions.indices.contains(game.ply) else { return nil }
        self.init(
            position: game.positions[game.ply],
            flipped: game.flipped,
            ply: game.ply,
            lastPly: game.lastPly,
            takesPictures: game.takesPictures,
            note: note
        )
    }
}
