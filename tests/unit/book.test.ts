import { describe, expect, it } from "vitest";
import { parseMoves } from "@/lib/chess/notation";
import { START_FEN } from "@/lib/chess/position";
import { readBook } from "./helpers";

const book = readBook();
const fenAfter = (moves: string) => parseMoves(moves).fen;
const fensOf = (moves: string) => parseMoves(moves).moves.map((move) => move.fen);

describe("OpeningBook", () => {
  it("names a position reached by its usual move order", () => {
    expect(book.openingAt(fenAfter("e4 e5 Nf3 Nc6 Bb5"))).toMatchObject({
      name: "Ruy Lopez",
      side: "white",
    });
    expect(book.openingAt(fenAfter("e4 c5"))).toMatchObject({
      eco: "B20",
      side: "black",
    });
  });

  it("names a position reached by transposition", () => {
    const direct = book.openingAt(fenAfter("d4 d5 c4 e6 Nc3 Nf6"));
    const transposed = book.openingAt(fenAfter("c4 e6 Nc3 d5 d4 Nf6"));
    expect(direct).toBeDefined();
    expect(transposed).toBe(direct);
  });

  it("falls back to the deepest named position of a line", () => {
    const fens = fensOf("e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 h4 h5 Kf1");
    expect(book.deepestOpening(fens)?.opening.family).toBe("Sicilian Defense");
  });

  it("only returns lines that pass through the searched position", () => {
    const lines = book.passingThrough(fenAfter("e4 e5 Nf3"));
    expect(lines.length).toBeGreaterThan(300);
    expect(lines.some((line) => line.sans.startsWith("d4"))).toBe(false);
  });

  it("lists continuations with book counts that never exceed the total", () => {
    const next = book.continuations(START_FEN);
    expect(next[0].san).toBe("e4");
    const total = next.reduce((sum, item) => sum + item.count, 0);
    expect(total).toBe(book.openings.length);
  });

  it("searches by ECO and by words in any order", () => {
    expect(
      book.searchByEco("b9").every((opening) => opening.eco.startsWith("B9")),
    ).toBe(true);
    expect(book.searchByName("najdorf sicilian").length).toBeGreaterThan(5);
    expect(book.searchByName("grunfeld").length).toBeGreaterThan(10);
  });
});
