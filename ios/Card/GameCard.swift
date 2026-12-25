import ActivityKit
import AppIntents
import SwiftUI
import WidgetKit

typealias GameState = GameAttributes.ContentState

struct GameCard: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: GameAttributes.self) { context in
            LockScreenCard(game: context.state)
                .activityBackgroundTint(.cardBackground)
                .activitySystemActionForegroundColor(.white)
        } dynamicIsland: { context in
            let game = context.state
            return DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Text(game.position.move)
                        .font(.headline)
                        .lineLimit(1)
                        .padding(.leading, 6)
                        .padding(.top, 2)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    ScoreBadge(position: game.position)
                        .padding(.trailing, 8)
                        .padding(.top, 4)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    HStack(spacing: 12) {
                        BoardView(position: game.position, flipped: game.flipped)
                            .frame(width: 84, height: 84)
                        VStack(alignment: .leading, spacing: 4) {
                            GameText(game: game)
                            Spacer(minLength: 0)
                            StepControls(game: game)
                        }
                    }
                    .frame(height: 84)
                    .padding(.horizontal, 6)
                }
            } compactLeading: {
                Image("wN")
                    .resizable()
                    .scaledToFit()
                    .frame(width: 22, height: 22)
            } compactTrailing: {
                CompactScore(position: game.position)
            } minimal: {
                CompactScore(position: game.position)
            }
            .keylineTint(.leaf)
        }
    }
}

struct LockScreenCard: View {
    var game: GameState

    var body: some View {
        HStack(spacing: 12) {
            HStack(spacing: 5) {
                EvaluationBar(white: game.position.white, flipped: game.flipped)
                BoardView(position: game.position, flipped: game.flipped)
                    .frame(width: 132, height: 132)
            }
            VStack(alignment: .leading, spacing: 4) {
                HStack(alignment: .firstTextBaseline, spacing: 6) {
                    Text(game.position.move)
                        .font(.headline)
                        .lineLimit(1)
                        .minimumScaleFactor(0.7)
                    Spacer(minLength: 0)
                    ScoreBadge(position: game.position)
                }
                GameText(game: game)
                Spacer(minLength: 0)
                StepControls(game: game)
            }
        }
        .frame(height: 132)
        .padding(12)
        .foregroundStyle(.white)
    }
}

struct GameText: View {
    var game: GameState

    private var detail: String {
        if let note = game.note { return note }
        return game.position.moves.isEmpty ? "Chưa có nước nào" : game.position.moves
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 2) {
            if let best = game.position.best {
                Text("Tốt nhất \(Text(best).bold())")
                    .font(.subheadline)
                    .foregroundStyle(Color.bestMove)
                    .lineLimit(1)
                    .minimumScaleFactor(0.8)
            }
            if !game.position.opening.isEmpty {
                Text(game.position.opening)
                    .foregroundStyle(Color.leaf)
                    .lineLimit(1)
            }
            Text(detail)
                .foregroundStyle(.secondary)
                .lineLimit(1)
                .minimumScaleFactor(0.8)
                .truncationMode(game.note == nil ? .head : .tail)
        }
        .font(.caption)
    }
}

struct StepControls: View {
    var game: GameState

    var body: some View {
        HStack(spacing: 6) {
            StepButton(offset: -1, icon: "chevron.left", label: "Lùi một nước", enabled: game.ply > 0)
            Text("\(game.ply)/\(game.lastPly)")
                .font(.caption.monospacedDigit())
                .foregroundStyle(.secondary)
                .frame(maxWidth: .infinity)
                .accessibilityLabel("Nước \(game.ply) trên \(game.lastPly)")
            StepButton(
                offset: 1,
                icon: "chevron.right",
                label: "Tiến một nước",
                enabled: game.ply < game.lastPly
            )
            if game.takesPictures {
                Button(intent: RefreshIntent()) {
                    CapsuleIcon(name: "arrow.clockwise", enabled: true)
                }
                .buttonStyle(.plain)
                .accessibilityLabel("Đọc ảnh chụp màn hình mới")
            }
        }
    }
}

struct StepButton: View {
    var offset: Int
    var icon: String
    var label: String
    var enabled: Bool

    var body: some View {
        Button(intent: StepIntent(offset: offset)) {
            CapsuleIcon(name: icon, enabled: enabled)
        }
        .buttonStyle(.plain)
        .disabled(!enabled)
        .accessibilityLabel(label)
    }
}

struct CapsuleIcon: View {
    var name: String
    var enabled: Bool

    var body: some View {
        Image(systemName: name)
            .font(.body.weight(.semibold))
            .frame(width: 44, height: 34)
            .background(.white.opacity(enabled ? 0.16 : 0.06), in: .capsule)
            .foregroundStyle(.white.opacity(enabled ? 1 : 0.35))
    }
}

struct ScoreBadge: View {
    var position: PinnedPosition

    var body: some View {
        if !position.score.isEmpty {
            let whiteLeads = (position.white ?? 0.5) >= 0.5
            Text(position.score)
                .font(.subheadline.weight(.semibold).monospacedDigit())
                .padding(.horizontal, 6)
                .padding(.vertical, 2)
                .background(whiteLeads ? Color.white : .blackSide, in: .rect(cornerRadius: 5))
                .foregroundStyle(whiteLeads ? .black : .white)
                .fixedSize()
        }
    }
}

struct CompactScore: View {
    var position: PinnedPosition

    var body: some View {
        Text(position.score.isEmpty ? "–" : position.score)
            .font(.caption.weight(.semibold).monospacedDigit())
            .foregroundStyle(Color.leaf)
            .minimumScaleFactor(0.6)
            .lineLimit(1)
    }
}

struct EvaluationBar: View {
    var white: Double?
    var flipped: Bool

    var body: some View {
        GeometryReader { proxy in
            ZStack(alignment: flipped ? .top : .bottom) {
                Color.blackSide
                Color.white.frame(height: proxy.size.height * (white ?? 0.5))
            }
        }
        .frame(width: 6)
        .clipShape(.capsule)
        .accessibilityHidden(true)
    }
}
