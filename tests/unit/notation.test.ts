import { describe, expect, it } from "vitest";
import { parseInput } from "@/lib/chess/input";
import { parseMoves } from "@/lib/chess/notation";
import { formatLine, START_FEN } from "@/lib/chess/position";

const sans = (input: string) => parseMoves(input).moves.map((move) => move.san);

describe("parseMoves", () => {
  it.each([
    ["1. e4 e5 2. Nf3 Nc6"],
    ["1.e4 e5 2.Nf3 Nc6"],
    ["e4 e5 Nf3 Nc6"],
    ["e4, e5, nf3, nc6"],
    ["e2e4 e7e5 g1f3 b8c6"],
    ["e4 e5 Mf3 Mc6"],
    ["1. e4 {hay} e5 2. Nf3! Nc6 1/2-1/2"],
  ])("reads %s", (input) => {
    expect(sans(input)).toEqual(["e4", "e5", "Nf3", "Nc6"]);
  });

  it("reads castling written with zeros and loose captures", () => {
    expect(sans("e4 e5 Nf3 Nc6 Bb5 a6 Bc6 dc6 0-0")).toEqual([
      "e4",
      "e5",
      "Nf3",
      "Nc6",
      "Bb5",
      "a6",
      "Bxc6",
      "dxc6",
      "O-O",
    ]);
  });

  it("prefers a pawn capture over a bishop move for lowercase b", () => {
    expect(sans("b4 a5 a3 axb4 axb4").at(-1)).toBe("axb4");
    expect(sans("b4 c5 bc5").at(-1)).toBe("bxc5");
    expect(sans("e4 e5 bc4").at(-1)).toBe("Bc4");
  });

  it("keeps an unfinished last token pending instead of failing", () => {
    const line = parseMoves("e4 e5 N");
    expect(line.error).toBeNull();
    expect(line.pending).toBe("N");
    expect(line.suggestions).toContain("Nf3");
  });

  it("reports the first illegal move", () => {
    const line = parseMoves("e4 e5 Nf6 ");
    expect(line.error).toEqual({ token: "Nf6", ply: 2 });
    expect(line.moves).toHaveLength(2);
  });
});

describe("parseInput", () => {
  it("recognises every supported kind of query", () => {
    expect(parseInput("").kind).toBe("empty");
    expect(parseInput("b90")).toEqual({ kind: "eco", code: "B90" });
    expect(parseInput("Sicilian").kind).toBe("name");
    expect(parseInput("b4").kind).toBe("moves");
    expect(parseInput(START_FEN)).toEqual({ kind: "fen", fen: START_FEN });
    expect(parseInput("1/2/3/4/5/6/7/8").kind).toBe("invalid");
  });

  it("completes a FEN that only has the piece placement", () => {
    expect(
      parseInput("rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq"),
    ).toMatchObject({ kind: "fen" });
  });

  it("reads a PGN with headers", () => {
    const parsed = parseInput('[Event "x"]\n[White "a"]\n\n1. d4 Nf6 2. c4 *');
    expect(parsed.kind === "pgn" && parsed.moves.map((m) => m.san)).toEqual([
      "d4",
      "Nf6",
      "c4",
    ]);
  });
});

describe("formatLine", () => {
  it("numbers moves from either side", () => {
    expect(formatLine(["e4", "e5", "Nf3"])).toBe("1. e4 e5 2. Nf3");
    expect(
      formatLine(
        ["e5", "Nf3"],
        "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1",
      ),
    ).toBe("1... e5 2. Nf3");
  });
});
