import { Chess, type Square } from "chess.js";
import { validateFen, type Side } from "../chess/position";

export const EMPTY = " ";

export const other = (side: Side): Side =>
  side === "white" ? "black" : "white";

export const squaresOf = (fen: string) =>
  fen
    .split(" ", 1)[0]
    .replaceAll("/", "")
    .replace(/\d/g, (gap) => EMPTY.repeat(Number(gap)));

export const squareAt = (name: string) =>
  (8 - Number(name[1])) * 8 + name.charCodeAt(0) - 97;

const nameOf = (index: number) =>
  `${"abcdefgh"[index % 8]}${8 - (index >> 3)}` as Square;

export function positionFen(squares: string, turn: Side) {
  const rows = Array.from({ length: 8 }, (_, row) =>
    squares
      .slice(row * 8, row * 8 + 8)
      .replace(/ +/g, (gap) => String(gap.length)),
  );
  const at = (square: string) => squares[squareAt(square)];
  const rights = [
    at("e1") === "K" && at("h1") === "R" ? "K" : "",
    at("e1") === "K" && at("a1") === "R" ? "Q" : "",
    at("e8") === "k" && at("h8") === "r" ? "k" : "",
    at("e8") === "k" && at("a8") === "r" ? "q" : "",
  ].join("");
  return `${rows.join("/")} ${turn === "white" ? "w" : "b"} ${rights || "-"} - 0 1`;
}

export function sideInCheck(squares: string): Side | null {
  const kings = { white: squares.indexOf("K"), black: squares.indexOf("k") };
  if (kings.white < 0 || kings.black < 0) return null;
  const chess = new Chess(positionFen(squares, "white"), {
    skipValidation: true,
  });
  if (chess.isAttacked(nameOf(kings.black), "w")) return "black";
  return chess.isAttacked(nameOf(kings.white), "b") ? "white" : null;
}

export function checkedFen(squares: string, turn: Side): string | null {
  const checked = sideInCheck(squares);
  if (checked && checked !== turn) return null;
  return validateFen(positionFen(squares, turn));
}
