import { describe, expect, it } from "vitest";
import { pathTo } from "@/lib/analysis/tree";
import { createWorkbenchStore } from "@/lib/analysis/workbench-store";
import { positionKey } from "@/lib/chess/position";
import type { PositionEval } from "@/lib/engine/evaluation";
import { pinnedGame } from "@/lib/live-card/pinned-game";
import { readBook } from "./helpers";

const evaluation = (value: number, best: string): PositionEval => ({
  lines: [{ score: { type: "cp", value }, depth: 18, pv: [best] }],
  best,
  depth: 18,
  multipv: 1,
  source: "engine",
});

const play = (...ucis: string[]) => {
  const store = createWorkbenchStore();
  store.getState().playUciLine(ucis);
  return store;
};

const keysOf = (store: ReturnType<typeof play>) => {
  const { tree, leaf } = store.getState();
  return pathTo(tree, leaf).map(({ fen }) => positionKey(fen));
};

describe("pinned game", () => {
  it("describes every position of the line, not only the current one", () => {
    const store = play("e2e4", "c7c5", "g1f3");
    store.getState().goToPly(1);
    const game = pinnedGame({
      page: "/analysis",
      state: store.getState(),
      evaluations: {},
      currentLine: {
        score: { type: "cp", value: 30 },
        depth: 20,
        pv: ["c7c5", "g1f3"],
      },
      book: readBook(),
    });
    expect(game).toMatchObject({ page: "/analysis", flipped: false, ply: 1 });
    expect(game.positions.map(({ move }) => move)).toEqual([
      "Thế ban đầu",
      "1. e4",
      "1... c5",
      "2. Nf3",
    ]);
    expect(game.positions.map(({ score }) => score)).toEqual([
      "",
      "+0.30",
      "",
      "",
    ]);
    expect(game.positions[0]).toMatchObject({
      board: "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR",
      white: null,
      from: null,
      to: null,
      opening: "",
    });
    expect(game.positions[3]).toMatchObject({
      from: "g1",
      to: "f3",
      moves: "1. e4 c5 2. Nf3",
      opening: "B27 Sicilian Defense",
    });
    expect(game.positions.map(({ best }) => best)).toEqual([
      null,
      "1... c5",
      null,
      null,
    ]);
  });

  it("names the best next move of every analysed position", () => {
    const store = play("e2e4", "e7e5", "d1h5", "e8e7", "h5e5");
    store.getState().goToPly(1);
    const keys = keysOf(store);
    const { positions } = pinnedGame({
      page: "/analysis",
      state: store.getState(),
      evaluations: {
        [keys[1]]: evaluation(20, "e7e5"),
        [keys[2]]: evaluation(30, "g1f3"),
        [keys[3]]: evaluation(-40, "b8c6"),
        [keys[5]]: {
          lines: [
            {
              score: { type: "mate", value: 0, winner: "white" },
              depth: 999,
              pv: [],
            },
          ],
          best: null,
          depth: 999,
          multipv: 999,
          source: "rule",
        },
      },
      currentLine: {
        score: { type: "cp", value: 25 },
        depth: 20,
        pv: ["c7c5"],
      },
      book: null,
    });
    expect(positions.map(({ best }) => best)).toEqual([
      null,
      "1... c5",
      "2. Nf3",
      "2... Nc6",
      null,
      null,
    ]);
    expect(positions[2]).toMatchObject({ bestFrom: "g1", bestTo: "f3" });
    expect(positions[5]).toMatchObject({ bestFrom: null, bestTo: null });
  });

  it("marks a mistake and fills the bar from White's side", () => {
    const store = play("e2e4", "e7e5", "d1h5", "e8e7");
    const keys = keysOf(store);
    const { positions } = pinnedGame({
      page: "/analysis",
      state: store.getState(),
      evaluations: {
        [keys[3]]: evaluation(-40, "b8c6"),
        [keys[4]]: evaluation(9000, "h5e5"),
      },
      currentLine: null,
      book: null,
    });
    expect(positions[4].move).toBe("2... Ke7??");
    expect(positions[4].white).toBeGreaterThan(0.95);
    expect(positions[3].white).toBeLessThan(0.5);
    expect(positions[3].opening).toBe("");
  });

  it("follows a flipped board", () => {
    const store = play("e2e4");
    store.getState().flip();
    const { flipped } = pinnedGame({
      page: "/analysis",
      state: store.getState(),
      evaluations: {},
      currentLine: null,
      book: null,
    });
    expect(flipped).toBe(true);
  });
});
