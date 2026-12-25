import { describe, expect, it } from "vitest";
import { pathTo } from "@/lib/analysis/tree";
import { createWorkbenchStore } from "@/lib/analysis/workbench-store";
import { placement } from "@/lib/chess/placement";
import { START_FEN } from "@/lib/chess/position";
import { summarizeGame } from "@/lib/live-card/summary";

const pathAfter = (...ucis: string[]) => {
  const store = createWorkbenchStore();
  store.getState().playUciLine(ucis);
  const { tree, current } = store.getState();
  return pathTo(tree, current);
};

const NAJDORF = [
  "e2e4",
  "c7c5",
  "g1f3",
  "d7d6",
  "d2d4",
  "c5d4",
  "f3d4",
  "g8f6",
  "b1c3",
  "a7a6",
];

describe("live card summary", () => {
  it("describes the starting position", () => {
    expect(
      summarizeGame({
        path: pathAfter(),
        score: { type: "cp", value: 26 },
        mark: "",
        opening: null,
      }),
    ).toEqual({
      title: "Thế ban đầu  +0.26",
      artist: "Chưa có nước nào",
      album: "ChessLab",
    });
  });

  it("shows the last move, its mark, the score and the recent moves", () => {
    expect(
      summarizeGame({
        path: pathAfter(...NAJDORF),
        score: { type: "cp", value: -120 },
        mark: "?",
        opening: "B90 Sicilian Defense: Najdorf Variation",
      }),
    ).toEqual({
      title: "5... a6?  −1.20",
      artist: "… 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6",
      album: "B90 Sicilian Defense: Najdorf Variation",
    });
  });

  it("names the opening instead of repeating a single move", () => {
    const first = {
      path: pathAfter("e2e4"),
      score: null,
      mark: "",
    };
    const opening = "B00 King's Pawn Game";
    expect(summarizeGame({ ...first, opening }).artist).toBe(opening);
    expect(summarizeGame({ ...first, opening: null }).artist).toBe("1. e4");
  });

  it("starts the recent moves on the right side when Black moved first", () => {
    const { artist, title } = summarizeGame({
      path: pathAfter(...NAJDORF.slice(0, 7)),
      score: null,
      mark: "",
      opening: null,
    });
    expect(title).toBe("4. Nxd4");
    expect(artist).toBe("… 1... c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4");
  });
});

describe("piece placement", () => {
  it("reads every piece of the starting position", () => {
    const pieces = placement(START_FEN);
    expect(pieces).toHaveLength(32);
    expect(pieces[0]).toEqual({ code: "bR", column: 0, row: 0 });
    expect(pieces.at(-1)).toEqual({ code: "wR", column: 7, row: 7 });
  });
});
