import UIKit
import WebKit

struct CardMessage: Decodable {
    enum Kind: String, Decodable {
        case status, pin, update, unpin, haptic
    }

    enum Strength: String, Decodable {
        case light, medium
    }

    var type: Kind
    var game: PinnedGame?
    var strength: Strength?
}

@MainActor
final class CardBridge: NSObject, WKScriptMessageHandlerWithReply {
    private let card: GameCardController
    private let light = UIImpactFeedbackGenerator(style: .light)
    private let medium = UIImpactFeedbackGenerator(style: .medium)

    init(card: GameCardController) {
        self.card = card
    }

    func userContentController(
        _ controller: WKUserContentController,
        didReceive message: WKScriptMessage
    ) async -> (Any?, String?) {
        guard
            message.frameInfo.isMainFrame,
            let text = message.body as? String,
            let request = try? JSONDecoder().decode(CardMessage.self, from: Data(text.utf8))
        else { return (nil, CardError.invalidGame.localizedDescription) }
        do {
            try await handle(request)
            return (card.state.reply, nil)
        } catch let error as CardError {
            return (nil, error.localizedDescription)
        } catch {
            return (nil, "Không ghim được ván cờ")
        }
    }

    private func handle(_ message: CardMessage) async throws {
        switch message.type {
        case .status:
            card.markSeen()
        case .unpin:
            await card.unpin()
        case .pin:
            guard let game = message.game else { throw CardError.invalidGame }
            try await card.pin(game)
        case .update:
            guard let game = message.game else { throw CardError.invalidGame }
            await card.update(game)
        case .haptic:
            let generator = message.strength == .medium ? medium : light
            generator.impactOccurred()
            generator.prepare()
        }
    }
}
