import {
  distance,
  luma,
  middleColor,
  shrink,
  type BoardBox,
  type Color,
  type Picture,
  type Small,
} from "./picture";

const LONGEST = 900;
const SMALLEST_SQUARE = 14;
const SQUARE_STEP = 0.25;
const PLACES = 5;
const EDGE_CAP = 60;
const CORNER = 0.08;
const LEAST_CONTRAST = 14;
const SAME = 0.3;
const LEAST_MATCHING = 50;
const STARTS = 4;

export interface Tiling {
  matching: number;
  contrast: number;
  grounds: Color[];
  corners: Color[][];
  light: Color;
  dark: Color;
}

function edges({ width, height, data }: Small) {
  const columns = new Float32Array(width);
  const rows = new Float32Array(height);
  const bright = new Float32Array(width * height);
  for (let i = 0; i < bright.length; i++) {
    bright[i] = luma(data[i * 3], data[i * 3 + 1], data[i * 3 + 2]);
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = y * width + x;
      if (x > 0) {
        columns[x] += Math.min(EDGE_CAP, Math.abs(bright[at] - bright[at - 1]));
      }
      if (y > 0) {
        rows[y] += Math.min(EDGE_CAP, Math.abs(bright[at] - bright[at - width]));
      }
    }
  }
  return { columns: widen(columns), rows: widen(rows) };
}

const widen = (profile: Float32Array) =>
  profile.map((value, index) =>
    Math.max(value, profile[index - 1] ?? 0, profile[index + 1] ?? 0),
  );

function places(profile: Float32Array, square: number) {
  const last = profile.length - 8 * square;
  const found: { at: number; score: number }[] = [];
  for (let at = -1; at <= last + 1; at++) {
    let score = 0;
    for (let line = 1; line < 8; line++) {
      score += profile[Math.round(at + line * square)] ?? 0;
    }
    const near = found.findIndex((other) => Math.abs(other.at - at) < 3);
    if (near >= 0) {
      if (found[near].score < score) found[near] = { at, score };
    } else if (
      found.length < PLACES ||
      score > found[found.length - 1].score
    ) {
      found.push({ at, score });
    }
    found.sort((a, b) => b.score - a.score);
    if (found.length > PLACES) found.pop();
  }
  return found;
}

export function tiling(
  colorAt: (x: number, y: number) => Color,
  { left, top, square }: BoardBox,
): Tiling {
  const corners: Color[][] = [];
  for (let row = 0; row < 8; row++) {
    for (let column = 0; column < 8; column++) {
      corners.push(
        [
          [CORNER, CORNER],
          [1 - CORNER, CORNER],
          [CORNER, 1 - CORNER],
          [1 - CORNER, 1 - CORNER],
        ].map(([u, v]) =>
          colorAt(left + (column + u) * square, top + (row + v) * square),
        ),
      );
    }
  }
  const grounds = corners.map(middleColor);
  const isLight = (index: number) => ((index >> 3) + index) % 2 === 0;
  const light = middleColor(grounds.filter((_, index) => isLight(index)));
  const dark = middleColor(grounds.filter((_, index) => !isLight(index)));
  const contrast = distance(light, dark);
  const matching = grounds.filter(
    (ground, index) =>
      distance(ground, isLight(index) ? light : dark) < SAME * contrast,
  ).length;
  return { matching, contrast, grounds, corners, light, dark };
}

const smallColor =
  ({ width, height, data }: Small) =>
  (x: number, y: number): Color => {
    const u = Math.min(width - 1, Math.max(0, Math.floor(x)));
    const v = Math.min(height - 1, Math.max(0, Math.floor(y)));
    const at = (v * width + u) * 3;
    return [data[at], data[at + 1], data[at + 2]];
  };

export const pictureColor =
  ({ width, height, data }: Picture) =>
  (x: number, y: number): Color => {
    const u = Math.min(width - 1, Math.max(0, Math.floor(x)));
    const v = Math.min(height - 1, Math.max(0, Math.floor(y)));
    const at = (v * width + u) * 4;
    return [data[at], data[at + 1], data[at + 2]];
  };

function sharpen(picture: Picture, start: BoardBox, reach: number) {
  const { width, height, data } = picture;
  const at = (x: number, y: number) => {
    const from = (y * width + x) * 4;
    return luma(data[from], data[from + 1], data[from + 2]);
  };
  const samples = 96;
  const strength = ({ left, top, square }: BoardBox) => {
    let total = 0;
    for (let line = 1; line < 8; line++) {
      const x = Math.round(left + line * square);
      const y = Math.round(top + line * square);
      for (let step = 0; step < samples; step++) {
        const along = ((step + 0.5) / samples) * 8 * square;
        const v = Math.round(top + along);
        const u = Math.round(left + along);
        if (x > 0 && x < width && v >= 0 && v < height) {
          total += Math.min(EDGE_CAP, Math.abs(at(x, v) - at(x - 1, v)));
        }
        if (y > 0 && y < height && u >= 0 && u < width) {
          total += Math.min(EDGE_CAP, Math.abs(at(u, y) - at(u, y - 1)));
        }
      }
    }
    return total;
  };
  let best = start;
  let score = strength(start);
  for (let step = reach; step >= 0.2; step /= 2) {
    for (let improved = true; improved; ) {
      improved = false;
      for (const [dx, dy, ds] of [
        [1, 0, 0],
        [-1, 0, 0],
        [0, 1, 0],
        [0, -1, 0],
        [0, 0, 0.25],
        [0, 0, -0.25],
        [-1, -1, 0.25],
        [1, 1, -0.25],
        [-1, 0, 0.25],
        [0, -1, 0.25],
        [1, 0, -0.25],
        [0, 1, -0.25],
      ]) {
        const next = {
          left: best.left + dx * step,
          top: best.top + dy * step,
          square: best.square + ds * step,
        };
        const value = strength(next);
        if (value > score) {
          best = next;
          score = value;
          improved = true;
        }
      }
    }
  }
  return { box: best, score };
}

export function findBoard(picture: Picture): (BoardBox & Tiling) | null {
  const small = shrink(picture, LONGEST);
  const { columns, rows } = edges(small);
  const colorAt = smallColor(small);
  const largest = Math.min(small.width, small.height) / 8 + SQUARE_STEP;
  const boards: { box: BoardBox; score: number; lines: number }[] = [];
  for (
    let square = SMALLEST_SQUARE;
    square <= largest;
    square += SQUARE_STEP
  ) {
    const across = places(columns, square);
    const down = places(rows, square);
    for (const x of across) {
      for (const y of down) {
        const box = { left: x.at, top: y.at, square };
        const { matching, contrast, light, dark } = tiling(colorAt, box);
        if (matching < LEAST_MATCHING || contrast < LEAST_CONTRAST) continue;
        if (luma(...light) < luma(...dark)) continue;
        const lines = x.score + y.score;
        const score = matching * square + lines / EDGE_CAP / 100;
        boards.push({ box, score, lines });
      }
    }
  }
  if (boards.length === 0) return null;
  const { box: rough } = boards.reduce((a, b) => (b.score > a.score ? b : a));
  const isNear = ({ box }: { box: BoardBox }) =>
    Math.abs(box.square - rough.square) < rough.square / 16 &&
    Math.abs(box.left - rough.left) < rough.square / 2 &&
    Math.abs(box.top - rough.top) < rough.square / 2;
  const starts = boards
    .filter(isNear)
    .sort((a, b) => b.lines - a.lines)
    .slice(0, STARTS);
  const { scale } = small;
  const colorIn = pictureColor(picture);
  const [best] = starts
    .map(({ box: { left, top, square } }) =>
      sharpen(
        picture,
        { left: left * scale, top: top * scale, square: square * scale },
        Math.max(1, scale * 1.5),
      ),
    )
    .map(({ box, score }) => ({ box, score, found: tiling(colorIn, box) }))
    .filter(
      ({ found }) =>
        found.matching >= LEAST_MATCHING && found.contrast >= LEAST_CONTRAST,
    )
    .sort((a, b) => b.score - a.score);
  return best ? { ...best.box, ...best.found } : null;
}
