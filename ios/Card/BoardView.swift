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
        }
        .aspectRatio(1, contentMode: .fit)
        .clipShape(.rect(cornerRadius: 6))
        .accessibilityElement()
        .accessibilityLabel("Bàn cờ sau \(position.move)")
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
    static let leaf = Color(red: 0.494, green: 0.757, blue: 0.396)
}
