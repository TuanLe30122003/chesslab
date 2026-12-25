import { describe, expect, it } from "vitest";
import { START_FEN } from "../../src/lib/chess/position";
import { findBoard } from "../../src/lib/vision/find-board";
import { classify, openNetwork } from "../../src/lib/vision/network";
import type { Picture } from "../../src/lib/vision/picture";
import saved from "../../src/lib/vision/pieces.json";
import {
  checkedFen,
  positionFen,
  sideInCheck,
} from "../../src/lib/vision/position";
import { readBoard, turnAround } from "../../src/lib/vision/read-board";

const squaresOf = (fen: string) =>
  fen
    .split(" ")[0]
    .replaceAll("/", "")
    .replace(/\d/g, (gap) => " ".repeat(Number(gap)));

function paint(
  width: number,
  height: number,
  colorAt: (x: number, y: number) => number[],
): Picture {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      data.set([...colorAt(x, y), 255], (y * width + x) * 4);
    }
  }
  return { width, height, data };
}

const boardAt =
  (left: number, top: number, square: number) => (x: number, y: number) => {
    const column = Math.floor((x - left) / square);
    const row = Math.floor((y - top) / square);
    if (column < 0 || column > 7 || row < 0 || row > 7) return [38, 36, 33];
    return (row + column) % 2 ? [118, 150, 86] : [238, 238, 210];
  };

const withPieces =
  (left: number, top: number, square: number) => (x: number, y: number) => {
    const column = Math.floor((x - left) / square);
    const row = Math.floor((y - top) / square);
    const u = (x - left) / square - column - 0.5;
    const v = (y - top) / square - row - 0.5;
    const isPiece = Math.abs(u) < 0.3 && Math.abs(v) < 0.35;
    const onBoard = column >= 0 && column < 8 && row >= 0 && row < 8;
    if (onBoard && isPiece && row < 2) return [20, 20, 20];
    if (onBoard && isPiece && row > 5) return [250, 250, 250];
    return boardAt(left, top, square)(x, y);
  };

describe("finding a board in a picture", () => {
  it.each([
    [390, 844, 0, 210, 48.75],
    [1280, 800, 137, 50, 72],
    [600, 500, 81, 33, 41.5],
  ])("in a %i by %i picture", (width, height, left, top, square) => {
    const found = findBoard(paint(width, height, boardAt(left, top, square)));
    expect(found?.left).toBeCloseTo(left, -0.5);
    expect(found?.top).toBeCloseTo(top, -0.5);
    expect(Math.abs(found!.square - square)).toBeLessThan(0.3);
  });

  it.each([
    [616, 1170, 22, 121, 70.4],
    [898, 1706, 7, 73, 96.7],
    [838, 1592, 36, 89, 97.8],
  ])("with pieces, in a %i by %i picture", (width, height, left, top, square) => {
    const found = findBoard(
      paint(width, height, withPieces(left, top, square)),
    );
    expect(Math.abs(found!.left - left)).toBeLessThan(square / 20);
    expect(Math.abs(found!.top - top)).toBeLessThan(square / 20);
    expect(found?.matching).toBe(64);
  });

  it("does not shift a board that is cut off by one row", () => {
    expect(findBoard(paint(600, 700, boardAt(20, 170, 70)))).toBeNull();
  });

  it("sees none in a plain picture or in stripes", () => {
    expect(findBoard(paint(400, 700, () => [40, 40, 40]))).toBeNull();
    const stripes = paint(400, 700, (x) =>
      Math.floor(x / 50) % 2 ? [240, 240, 240] : [90, 90, 90],
    );
    expect(findBoard(stripes)).toBeNull();
  });

  it("reads an empty board as a position without a known turn", () => {
    const reading = readBoard(
      paint(480, 700, boardAt(0, 100, 60)),
      openNetwork(saved),
    );
    expect(reading?.squares.replace(/[Kk]/g, " ").trim()).toBe("");
    expect(reading?.turn).toBeNull();
  });
});

describe("turning squares into a position", () => {
  const start = squaresOf(START_FEN);

  it("writes the starting position with every castling right", () => {
    expect(positionFen(start, "white")).toBe(START_FEN);
  });

  it("drops castling when the king or the rook has moved", () => {
    const squares = squaresOf("r3k1r1/8/8/8/8/8/8/R4K1R");
    expect(positionFen(squares, "black")).toBe(
      "r3k1r1/8/8/8/8/8/8/R4K1R b q - 0 1",
    );
  });

  it("gives the turn to the side in check", () => {
    const squares = squaresOf("4k3/8/8/8/8/8/4r3/4K3");
    expect(sideInCheck(squares)).toBe("white");
    expect(checkedFen(squares, "black")).toBeNull();
    expect(checkedFen(squares, "white")).toContain(" w ");
  });

  it("refuses a position without both kings", () => {
    expect(checkedFen(squaresOf("8/8/8/8/8/8/8/4K3"), "white")).toBeNull();
  });

  it("turns a reading around and back", () => {
    const reading = {
      squares: start,
      orientation: "white" as const,
      turn: "white" as const,
      lit: [3],
      doubtful: [0, 12],
    };
    const turned = turnAround(reading);
    expect(turned.squares[0]).toBe("R");
    expect(turned.orientation).toBe("black");
    expect(turned.lit).toEqual([60]);
    expect(turned.doubtful).toEqual([63, 51]);
    expect(turnAround(turned)).toEqual(reading);
  });
});

it("gives every kind of square a share of the certainty", () => {
  const network = openNetwork(saved);
  const scores = classify(network, new Float32Array(network.side ** 2 * 3));
  const total = scores.reduce((sum, score) => sum + Math.exp(score), 0);
  expect(scores).toHaveLength(13);
  expect(total).toBeCloseTo(1, 4);
});
