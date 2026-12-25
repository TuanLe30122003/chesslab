import { createTree } from "../analysis/tree";
import { createWorkbenchStore } from "../analysis/workbench-store";
import type { ParsedInput } from "../chess/input";
import { lineFromSans } from "../chess/notation";
import { foldText, type OpeningBook } from "./book";
import { guideForFamily } from "./guides";
import type { Opening } from "./types";

export const explorerStore = createWorkbenchStore();

export const VOLUMES = ["A", "B", "C", "D", "E"] as const;
export type Volume = (typeof VOLUMES)[number];

export interface OpeningFilters {
  volume: Volume | null;
  side: Opening["side"] | null;
}

const aliases = new Map<string, string>();

export function viAlias({ family }: Opening) {
  let alias = aliases.get(family);
  if (alias === undefined) {
    const guide = guideForFamily(family);
    alias = guide ? foldText(`${guide.viName} ${guide.tags.join(" ")}`) : "";
    aliases.set(family, alias);
  }
  return alias;
}

const byLength = (a: Opening, b: Opening) =>
  a.path.length - b.path.length || a.eco.localeCompare(b.eco);

function matching(book: OpeningBook, parsed: ParsedInput): Opening[] {
  switch (parsed.kind) {
    case "empty":
      return book.openings;
    case "eco":
      return book.searchByEco(parsed.code);
    case "name":
      return /^[a-e]\d?$/i.test(parsed.text)
        ? book.searchByEco(parsed.text)
        : book.searchByName(parsed.text, viAlias);
    case "moves":
      return parsed.line.moves.length > 0
        ? book.passingThrough(parsed.line.fen)
        : [];
    case "pgn":
    case "fen":
      return book.passingThrough(parsed.fen);
    default:
      return [];
  }
}

export const searchOpenings = (
  book: OpeningBook,
  parsed: ParsedInput,
  { volume, side }: OpeningFilters,
) =>
  matching(book, parsed)
    .filter(
      (opening) =>
        (volume === null || opening.eco[0] === volume) &&
        (side === null || opening.side === side),
    )
    .sort(byLength);

export function showParsed(parsed: ParsedInput) {
  const { loadMoves, load } = explorerStore.getState();
  if (parsed.kind === "moves") loadMoves(parsed.line.moves);
  else if (parsed.kind === "pgn") loadMoves(parsed.moves);
  else if (parsed.kind === "fen") load({ tree: createTree(parsed.fen) });
}

export const showLine = (sans: string) =>
  explorerStore.getState().loadMoves(lineFromSans(sans));
