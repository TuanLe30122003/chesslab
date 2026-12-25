import Foundation
import Testing
@testable import ChessLab

private let message = """
{
  "type": "pin",
  "game": {
    "page": "/study?id=7",
    "flipped": true,
    "ply": 1,
    "positions": [
      {
        "move": "Thế ban đầu", "score": "", "moves": "", "board": "8/8/8/8/8/8/8/8",
        "white": null, "from": null, "to": null, "opening": ""
      },
      {
        "move": "1. e4", "score": "+0.26", "moves": "1. e4", "board": "8/8/8/8/4P3/8/8/8",
        "white": 0.52, "from": "e2", "to": "e4", "opening": "B00 King's Pawn Game",
        "best": "1... e5", "bestFrom": "e7", "bestTo": "e5"
      }
    ]
  }
}
"""

func sampleGame() throws -> PinnedGame {
    try #require(JSONDecoder().decode(CardMessage.self, from: Data(message.utf8)).game)
}

struct PinnedGameTests {
    @Test func readsAMessageFromTheSite() throws {
        let game = try sampleGame()
        #expect(game.page == "/study?id=7")
        #expect(game.lastPly == 1)
        #expect(game.positions[0].white == nil)
        #expect(game.positions[1].to == "e4")
        #expect(game.positions[0].best == nil)
        #expect(game.positions[1].best == "1... e5")
        #expect(!game.takesPictures)
    }

    @Test func readsAHapticMessage() throws {
        let text = #"{"type":"haptic","strength":"medium"}"#
        let message = try JSONDecoder().decode(CardMessage.self, from: Data(text.utf8))
        #expect(message.type == .haptic)
        #expect(message.strength == .medium)
        #expect(message.game == nil)
    }

    @Test(arguments: [(-3, 0), (0, 0), (1, 1), (9, 1)])
    func staysInsideTheGame(wanted: Int, expected: Int) throws {
        #expect(try sampleGame().at(ply: wanted).ply == expected)
    }

    @Test func showsOnlyTheCurrentPosition() throws {
        let content = try #require(GameAttributes.ContentState(sampleGame()))
        #expect(content.position.move == "1. e4")
        #expect(content.flipped)
        #expect(content.ply == 1)
        #expect(content.lastPly == 1)
        #expect(try JSONEncoder().encode(content).count < 4096)
    }

    @Test func refusesAPlyThatDoesNotExist() throws {
        var game = try sampleGame()
        game.ply = 2
        #expect(GameAttributes.ContentState(game) == nil)
        game.positions = []
        #expect(GameAttributes.ContentState(game.at(ply: 0)) == nil)
    }
}
