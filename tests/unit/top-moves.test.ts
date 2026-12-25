import { describe, expect, it } from "vitest";
import { START_FEN } from "@/lib/chess/position";
import type { EvalLine } from "@/lib/engine/evaluation";
import type { Score } from "@/lib/engine/score";
import { topMoves } from "@/lib/engine/top-moves";

const line = (score: Score, ...pv: string[]): EvalLine => ({
  score,
  depth: 18,
  pv,
});
const cp = (value: number): Score => ({ type: "cp", value });
const BLACK_TO_MOVE =
  "rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1";

describe("topMoves", () => {
  it("ranks moves with their distance from the best one", () => {
    const moves = topMoves(START_FEN, [
      line(cp(35), "e2e4", "e7e5", "g1f3"),
      line(cp(30), "d2d4", "d7d5"),
      line(cp(-120), "g2g4", "d7d5"),
    ]);
    expect(moves.map((move) => move.san)).toEqual(["e4", "d4", "g4"]);
    expect(moves.map((move) => move.behind)).toEqual([0, 5, 155]);
    expect(moves[0].verdict).toBe("best");
    expect(moves[1].verdict).toBe("good");
    expect(moves[2].verdict).toBe("mistake");
    expect(moves[0].continuation).toEqual(["e5", "Nf3"]);
  });

  it("measures the distance from the side to move", () => {
    const moves = topMoves(BLACK_TO_MOVE, [
      line(cp(25), "e7e5"),
      line(cp(60), "g7g5"),
    ]);
    expect(moves.map((move) => move.behind)).toEqual([0, 35]);
  });

  it("gives no pawn distance when a forced mate is involved", () => {
    const moves = topMoves(START_FEN, [
      line({ type: "mate", value: 3 }, "e2e4"),
      line(cp(300), "d2d4"),
    ]);
    expect(moves.map((move) => move.behind)).toEqual([null, null]);
  });

  it("lists a move once while the search is still reordering", () => {
    const moves = topMoves(START_FEN, [
      line(cp(35), "e2e4"),
      line(cp(33), "e2e4"),
      line(cp(30), "d2d4"),
    ]);
    expect(moves.map((move) => move.uci)).toEqual(["e2e4", "d2d4"]);
  });

  it("keeps at most five moves", () => {
    const pawns = ["a2a3", "b2b3", "c2c3", "d2d3", "e2e3", "f2f3", "g2g3"];
    const lines = pawns.map((uci) => line(cp(0), uci));
    expect(topMoves(START_FEN, lines)).toHaveLength(5);
    expect(topMoves(START_FEN, [])).toEqual([]);
  });
});
