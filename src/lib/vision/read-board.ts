import { START_FEN, type Side } from "../chess/position";
import { findBoard, pictureColor, type Tiling } from "./find-board";
import { classify, type Network } from "./network";
import {
  crop,
  distance,
  luma,
  middle,
  type BoardBox,
  type Color,
  type Picture,
} from "./picture";
import { EMPTY, other, positionFen, sideInCheck } from "./position";

const PIECES = `${EMPTY}KQRBNPkqrbnp`;
const HIGHLIGHT = 0.16;
const PATCH = 3;
const CLEAR_LEAD = 3;

export interface BoardReading {
  squares: string;
  orientation: Side;
  turn: Side | null;
  lit: number[];
  doubtful: number[];
}

function describe(cell: Float32Array, side: number) {
  const patches: Color[] = [1, side - PATCH - 1].flatMap((y) =>
    [1, side - PATCH - 1].map((x) => {
      const sum: Color = [0, 0, 0];
      for (let i = 0; i < PATCH; i++) {
        for (let j = 0; j < PATCH; j++) {
          const at = ((y + i) * side + x + j) * 3;
          sum[0] += cell[at];
          sum[1] += cell[at + 1];
          sum[2] += cell[at + 2];
        }
      }
      return sum.map((value) => value / PATCH ** 2) as Color;
    }),
  );
  const ground = [0, 1, 2].map((channel) =>
    middle(patches.map((patch) => patch[channel])),
  ) as Color;
  const level = luma(...ground);
  const input = new Float32Array(cell.length);
  for (let i = 0; i < cell.length; i += 3) {
    const color: Color = [cell[i], cell[i + 1], cell[i + 2]];
    const bright = luma(...color);
    input[i] = 2 * (bright - level);
    input[i + 1] = 2 * distance(color, ground);
    input[i + 2] = 2 * (bright - 0.5);
  }
  return input;
}

function settle(scores: Float32Array[]) {
  const chosen = scores.map((row, index) => {
    const edge = index < 8 || index >= 56;
    let best = 0;
    for (let k = 1; k < row.length; k++) {
      if (k === 1 || k === 7 || (edge && (k === 6 || k === 12))) continue;
      if (row[k] > row[best]) best = k;
    }
    return best;
  });
  const kings: number[] = [];
  for (const king of [1, 7]) {
    let best = -1;
    let gain = -Infinity;
    for (const [index, row] of scores.entries()) {
      const value = row[king] - row[chosen[index]];
      if (!kings.includes(index) && value > gain) {
        gain = value;
        best = index;
      }
    }
    kings.push(best);
  }
  chosen[kings[0]] = 1;
  chosen[kings[1]] = 7;
  for (const pawn of [6, 12]) {
    const rest = (row: Float32Array) =>
      row.reduce(
        (best, value, k) =>
          k === 1 || k === 6 || k === 7 || k === 12 || value <= row[best]
            ? best
            : k,
        0,
      );
    const extra = chosen
      .flatMap((value, index) => (value === pawn ? [index] : []))
      .sort(
        (a, b) =>
          scores[b][pawn] -
          scores[b][rest(scores[b])] -
          (scores[a][pawn] - scores[a][rest(scores[a])]),
      )
      .slice(8);
    for (const index of extra) chosen[index] = rest(scores[index]);
  }
  return chosen;
}

function labelWidth(
  picture: Picture,
  { left, top, square, grounds }: BoardBox & Tiling,
  row: number,
  column: number,
) {
  const colorAt = pictureColor(picture);
  const ground = grounds[row * 8 + column];
  const inked = (u: number, v: number) =>
    distance(colorAt(u, v), ground) > 24;
  const x0 = left + (column + (column ? 0.84 : 0.015)) * square;
  const y0 = top + (row + 0.03) * square;
  let first = Infinity;
  let last = -Infinity;
  let low = Infinity;
  let high = -Infinity;
  for (let y = 0; y < 0.2 * square; y++) {
    for (let x = 0; x < 0.145 * square; x++) {
      if (!inked(x0 + x, y0 + y)) continue;
      first = Math.min(first, x);
      last = Math.max(last, x);
      low = Math.min(low, y);
      high = Math.max(high, y);
    }
  }
  const tall = high - low + 1;
  return tall > 0.08 * square ? (last - first + 1) / tall : null;
}

function whiteBelow(
  picture: Picture,
  board: BoardBox & Tiling,
  chosen: number[],
): boolean {
  const rows = { white: [] as number[], black: [] as number[] };
  for (const [index, piece] of chosen.entries()) {
    if (piece) rows[piece < 7 ? "white" : "black"].push(index >> 3);
  }
  const mean = (values: number[]) =>
    values.reduce((sum, value) => sum + value, 0) / values.length;
  const lead = mean(rows.white) - mean(rows.black);
  if (Math.abs(lead) > CLEAR_LEAD) return lead > 0;
  for (const column of [0, 7]) {
    const above = labelWidth(picture, board, 0, column);
    const below = labelWidth(picture, board, 7, column);
    if (above === null || below === null) continue;
    if (above > below * 1.2) return true;
    if (below > above * 1.2) return false;
  }
  return lead >= 0;
}

const litSquares = ({ corners, light, dark, contrast }: Tiling) =>
  corners.flatMap((colors, index) => {
    const own = ((index >> 3) + index) % 2 ? dark : light;
    return colors.every((color) => distance(color, own) > HIGHLIGHT * contrast)
      ? [index]
      : [];
  });

function lastMover(lit: number[], chosen: number[]) {
  const sides = new Set(
    lit.flatMap((index) =>
      chosen[index] ? [chosen[index] < 7 ? "white" : "black"] : [],
    ),
  );
  const left = lit.some((index) => chosen[index] === 0);
  if (!left || lit.length > 4 || sides.size !== 1) return null;
  return sides.has("white") ? "white" : "black";
}

export const turnAround = (reading: BoardReading): BoardReading => ({
  ...reading,
  squares: [...reading.squares].reverse().join(""),
  orientation: other(reading.orientation),
  lit: reading.lit.map((index) => 63 - index),
  doubtful: reading.doubtful.map((index) => 63 - index),
});

export function readBoard(
  picture: Picture,
  network: Network,
): BoardReading | null {
  const board = findBoard(picture);
  if (!board) return null;
  const { left, top, square } = board;
  const scores = Array.from({ length: 64 }, (_, index) =>
    classify(
      network,
      describe(
        crop(
          picture,
          left + (index % 8) * square,
          top + (index >> 3) * square,
          square,
          network.side,
        ),
        network.side,
      ),
    ),
  );
  const chosen = settle(scores);
  const doubtful = chosen.flatMap((piece, index) =>
    scores[index][piece] < Math.log(0.5) ? [index] : [],
  );
  const upright = whiteBelow(picture, board, chosen);
  const lit = litSquares(board);
  const mover = lastMover(lit, chosen);
  const squares = chosen.map((piece) => PIECES[piece]);
  const turned = upright ? squares : squares.reverse();
  const text = turned.join("");
  const standard = positionFen(text, "white") === START_FEN;
  const turn =
    sideInCheck(text) ??
    (mover && other(mover)) ??
    (standard ? "white" : null);
  return {
    squares: text,
    orientation: upright ? "white" : "black",
    turn,
    lit: upright ? lit : lit.map((index) => 63 - index),
    doubtful: upright ? doubtful : doubtful.map((index) => 63 - index),
  };
}
