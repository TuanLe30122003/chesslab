import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Chess } from "chess.js";
import { rawGraph } from "chess-openings-graph";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const target = join(root, "public", "data", "openings.json");

const positionKey = (fen) => fen.split(" ").slice(0, 4).join(" ");

const positions = [];
const indexByKey = new Map();
const lineCache = new Map();

const indexOf = (key) => {
  const known = indexByKey.get(key);
  if (known !== undefined) return known;
  const index = positions.length;
  positions.push(key);
  indexByKey.set(key, index);
  return index;
};

indexOf(positionKey(new Chess().fen()));

const walk = (sans) => {
  const id = sans.join(" ");
  const cached = lineCache.get(id);
  if (cached) return cached;
  const parent =
    sans.length > 1
      ? walk(sans.slice(0, -1))
      : { fen: new Chess().fen(), path: [] };
  const chess = new Chess(parent.fen);
  const move = chess.move(sans[sans.length - 1], { strict: true });
  const fen = chess.fen();
  const result = {
    fen,
    san: move.san,
    path: [...parent.path, indexOf(positionKey(fen))],
  };
  lineCache.set(id, result);
  return result;
};

const openings = Object.values(rawGraph)
  .map((node) => {
    const sans = node.pgn
      .replace(/\d+\.+/g, " ")
      .trim()
      .split(/\s+/);
    return [node.eco, node.name, sans.join(" "), walk(sans).path];
  })
  .sort(
    (a, b) =>
      a[0].localeCompare(b[0]) ||
      a[3].length - b[3].length ||
      a[1].localeCompare(b[1]) ||
      a[2].localeCompare(b[2]),
  );

await mkdir(dirname(target), { recursive: true });
await writeFile(target, JSON.stringify({ positions, openings }));

console.log(`${openings.length} openings, ${positions.length} positions`);
