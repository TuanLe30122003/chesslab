import { Chess } from "chess.js";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { mainline, pathTo } from "../../src/lib/analysis/tree";
import {
  createWorkbenchStore,
  type WorkbenchStore,
} from "../../src/lib/analysis/workbench-store";
import { lineFromSans } from "../../src/lib/chess/notation";
import { START_FEN, turnOf, type Side } from "../../src/lib/chess/position";
import { OpeningBook } from "../../src/lib/openings/book";
import { linesBetween, openReading } from "../../src/lib/vision/follow-game";
import { squareAt, squaresOf } from "../../src/lib/vision/position";

const book = new OpeningBook(
  JSON.parse(readFileSync("public/data/openings.json", "utf8")),
);

function pictureOf(sans: string, known = true) {
  const line = lineFromSans(sans);
  const last = line[line.length - 1];
  const fen = last?.fen ?? START_FEN;
  return {
    squares: squaresOf(fen),
    orientation: "white" as const,
    turn: known ? turnOf(fen) : null,
    lit: known && last ? [squareAt(last.from), squareAt(last.to)] : [],
    doubtful: [],
  };
}

const pictureOfFen = (fen: string, turn: Side | null) => ({
  squares: squaresOf(fen),
  orientation: "white" as const,
  turn,
  lit: [],
  doubtful: [],
});

const shownMoves = (store: WorkbenchStore) => {
  const { tree, current } = store.getState();
  return pathTo(tree, current)
    .slice(1)
    .map((node) => node.move?.san)
    .join(" ");
};

const GAME =
  "e4 e5 Nf3 Nc6 Bc4 Bc5 O-O Nf6 d3 d6 c3 a6 Bb3 Ba7 h3 O-O Re1 h6 Nbd2 Re8";

describe("following a game through pictures", () => {
  it.each([1, 2, 3])("writes down every move, %i moves apart", (gap) => {
    const store = createWorkbenchStore();
    const sans = GAME.split(" ");
    const until = Math.floor(sans.length / gap) * gap;
    for (let ply = gap; ply <= until; ply += gap) {
      const opened = openReading(
        store,
        pictureOf(sans.slice(0, ply).join(" ")),
        book,
      );
      expect(opened?.moves).toHaveLength(gap);
    }
    expect(shownMoves(store)).toBe(sans.slice(0, until).join(" "));
    expect(mainline(store.getState().tree)).toHaveLength(until + 1);
  });

  it("finds the moves of an opening from one picture", () => {
    const najdorf = "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6";
    const store = createWorkbenchStore();
    openReading(store, pictureOf(najdorf), book);
    expect(shownMoves(store)).toBe(najdorf);
  });

  it("prefers the order that openings are played in", () => {
    const store = createWorkbenchStore();
    openReading(store, pictureOf("e4 c5"), book);
    openReading(store, pictureOf("e4 c5 Nf3 d6 d4 cxd4"), book);
    expect(shownMoves(store)).toBe("e4 c5 Nf3 d6 d4 cxd4");
  });

  it("works out whose turn it is from the moves", () => {
    const store = createWorkbenchStore();
    openReading(store, pictureOf("e4 e5", false), null);
    openReading(store, pictureOf("e4 e5 Nf3", false), null);
    expect(shownMoves(store)).toBe("e4 e5 Nf3");
  });

  it("ends with the highlighted move when several orders fit", () => {
    const store = createWorkbenchStore();
    openReading(store, pictureOf("h4 a5 g3 b6"), null);
    expect(shownMoves(store)).toMatch(/ b6$/);
    const other = createWorkbenchStore();
    openReading(other, pictureOf("h4 b6 g3 a5"), null);
    expect(shownMoves(other)).toMatch(/ a5$/);
  });

  it("goes back to a position it has already seen", () => {
    const store = createWorkbenchStore();
    openReading(store, pictureOf("e4 e5 Nf3 Nc6"), book);
    const { tree } = store.getState();
    const opened = openReading(store, pictureOf("e4 e5"), book);
    expect(opened).toMatchObject({ moves: [], followed: true });
    expect(store.getState().tree).toBe(tree);
    expect(shownMoves(store)).toBe("e4 e5");
  });

  it("keeps the old moves as a variation after a move is taken back", () => {
    const store = createWorkbenchStore();
    openReading(store, pictureOf("e4 e5 Nf3 Nc6 Bb5"), book);
    openReading(store, pictureOf("e4 e5 Nf3 Nc6 Bc4 Bc5"), book);
    expect(shownMoves(store)).toBe("e4 e5 Nf3 Nc6 Bc4 Bc5");
    const { tree } = store.getState();
    expect(Object.values(tree.nodes).map((node) => node.move?.san)).toContain(
      "Bb5",
    );
  });

  it("starts a new game apart from the old one, and undo brings it back", () => {
    const store = createWorkbenchStore();
    openReading(store, pictureOf("e4 e5 Nf3 Nc6"), book);
    openReading(store, pictureOf("d4 d5 c4"), book);
    expect(shownMoves(store)).toBe("d4 d5 c4");
    expect(Object.keys(store.getState().tree.nodes)).toHaveLength(4);
    store.getState().undo();
    expect(shownMoves(store)).toBe("e4 e5 Nf3 Nc6");
  });

  it("follows on from a position it could not explain", () => {
    const store = createWorkbenchStore();
    const first = "8/5k2/8/3R4/8/8/6r1/3K4 w - - 0 1";
    const opened = openReading(store, pictureOfFen(first, "white"), book);
    expect(opened).toMatchObject({ moves: [], followed: false });
    openReading(
      store,
      pictureOfFen("8/4k3/8/7R/8/8/6r1/3K4 w - - 0 1", "white"),
      book,
    );
    expect(shownMoves(store)).toBe("Rh5 Ke7");
  });

  it("asks when neither the picture nor the game tells the turn", () => {
    const store = createWorkbenchStore();
    const { tree } = store.getState();
    const unknown = pictureOfFen("8/5k2/8/3R4/8/8/6r1/3K4 w - - 0 1", null);
    expect(openReading(store, unknown, book)).toBeNull();
    expect(store.getState().tree).toBe(tree);
  });

  it.each([
    ["castling", "r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1", "O-O-O O-O"],
    ["en passant", "4k3/3p4/8/4P3/8/8/8/4K3 b - - 0 1", "d5 exd6"],
    ["promotion", "3rk3/2P5/8/8/8/8/8/4K3 w - - 0 1", "cxd8=N Kxd8"],
  ])("understands %s", (_, fen, sans) => {
    const store = createWorkbenchStore();
    openReading(store, pictureOfFen(fen, turnOf(fen)), null);
    const chess = new Chess(fen);
    for (const san of sans.split(" ")) {
      const after = chess.move(san).after;
      openReading(store, pictureOfFen(after, turnOf(after)), null);
    }
    expect(shownMoves(store)).toBe(sans);
  });

  it("gives up quickly on an unrelated position", () => {
    const goal = pictureOf(GAME);
    expect(linesBetween(START_FEN, goal, 6)).toEqual([]);
  });
});
