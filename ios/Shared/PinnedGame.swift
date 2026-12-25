import Foundation

struct PinnedPosition: Codable, Hashable, Sendable {
    var board: String
    var move: String
    var score: String
    var moves: String
    var opening: String
    var white: Double?
    var from: String?
    var to: String?
}

struct PinnedGame: Codable, Hashable, Sendable {
    var page: String
    var flipped: Bool
    var ply: Int
    var positions: [PinnedPosition]

    var lastPly: Int { positions.count - 1 }

    func at(ply wanted: Int) -> PinnedGame {
        var game = self
        game.ply = min(max(wanted, 0), max(lastPly, 0))
        return game
    }
}
