import SwiftUI

struct PlacedPiece: Equatable {
    var name: String
    var column: Int
    var row: Int
}

func placement(of board: String) -> [PlacedPiece] {
    board.split(separator: "/").enumerated().flatMap { row, text in
        var column = 0
        var pieces: [PlacedPiece] = []
        for character in text {
            if let empty = character.wholeNumberValue {
                column += empty
                continue
            }
            let side = character.isUppercase ? "w" : "b"
            pieces.append(PlacedPiece(name: side + character.uppercased(), column: column, row: row))
            column += 1
        }
        return pieces
    }
}

struct BoardView: View {
    var position: PinnedPosition
    var flipped: Bool

    var body: some View {
        Canvas { context, size in
            let cell = size.width / 8
            func rect(_ column: Int, _ row: Int) -> CGRect {
                CGRect(
                    x: CGFloat(flipped ? 7 - column : column) * cell,
                    y: CGFloat(flipped ? 7 - row : row) * cell,
                    width: cell,
                    height: cell
                )
            }
            context.fill(Path(CGRect(origin: .zero, size: size)), with: .color(.boardLight))
            for index in 0..<64 where (index % 8 + index / 8) % 2 == 1 {
                context.fill(Path(rect(index % 8, index / 8)), with: .color(.boardDark))
            }
            for square in [position.from, position.to].compactMap({ $0 }) {
                guard let (column, row) = coordinates(of: square) else { continue }
                context.fill(Path(rect(column, row)), with: .color(.lastMove))
            }
            for piece in placement(of: position.board) {
                context.draw(Image(piece.name), in: rect(piece.column, piece.row))
            }
            if let from = position.bestFrom.flatMap(coordinates), let to = position.bestTo.flatMap(coordinates) {
                let start = rect(from.0, from.1)
                let end = rect(to.0, to.1)
                context.fill(
                    arrow(
                        from: CGPoint(x: start.midX, y: start.midY),
                        to: CGPoint(x: end.midX, y: end.midY),
                        cell: cell
                    ),
                    with: .color(.bestMove.opacity(0.88))
                )
            }
        }
        .aspectRatio(1, contentMode: .fit)
        .clipShape(.rect(cornerRadius: 6))
        .accessibilityElement()
        .accessibilityLabel("Bàn cờ sau \(position.move)")
    }

    private func arrow(from start: CGPoint, to end: CGPoint, cell: CGFloat) -> Path {
        let length = hypot(end.x - start.x, end.y - start.y)
        let half = cell * 0.13
        let head = cell * 0.55
        var path = Path()
        path.addLines([
            CGPoint(x: 0, y: -half),
            CGPoint(x: length - head, y: -half),
            CGPoint(x: length - head, y: -cell * 0.34),
            CGPoint(x: length, y: 0),
            CGPoint(x: length - head, y: cell * 0.34),
            CGPoint(x: length - head, y: half),
            CGPoint(x: 0, y: half),
        ])
        path.closeSubpath()
        return path
            .applying(CGAffineTransform(rotationAngle: atan2(end.y - start.y, end.x - start.x)))
            .applying(CGAffineTransform(translationX: start.x, y: start.y))
    }

    private func coordinates(of square: String) -> (Int, Int)? {
        guard
            let file = square.first?.asciiValue,
            let rank = square.last?.wholeNumberValue,
            (97...104).contains(file), (1...8).contains(rank)
        else { return nil }
        return (Int(file) - 97, 8 - rank)
    }
}

extension Color {
    static let boardLight = Color(red: 0.894, green: 0.890, blue: 0.820)
    static let boardDark = Color(red: 0.420, green: 0.541, blue: 0.341)
    static let lastMove = Color(red: 0.980, green: 0.839, blue: 0.275).opacity(0.48)
    static let cardBackground = Color(red: 0.090, green: 0.094, blue: 0.082)
    static let blackSide = Color(red: 0.235, green: 0.243, blue: 0.220)
    static let bestMove = Color(red: 0.290, green: 0.639, blue: 0.780)
    static let leaf = Color(red: 0.494, green: 0.757, blue: 0.396)
}
