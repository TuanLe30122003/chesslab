import { parsePgn, PgnError } from "../analysis/pgn";
import { mainline } from "../analysis/tree";
import { looksLikeMoves, parseMoves, type ParsedLine } from "./notation";
import { validateFen, type PlayedMove } from "./position";

export type ParsedInput =
  | { kind: "empty" }
  | { kind: "fen"; fen: string }
  | { kind: "eco"; code: string }
  | { kind: "pgn"; moves: PlayedMove[]; fen: string }
  | { kind: "moves"; line: ParsedLine }
  | { kind: "name"; text: string }
  | { kind: "invalid"; message: string };

export function parseInput(input: string): ParsedInput {
  const text = input.trim();
  if (!text) return { kind: "empty" };

  if ((text.match(/\//g) ?? []).length >= 7 && !text.includes("[")) {
    const fields = text.split(/\s+/);
    const defaults = ["", "w", "-", "-", "0", "1"];
    const complete = defaults
      .map((fallback, index) => fields[index] ?? fallback)
      .join(" ");
    const fen = validateFen(complete);
    return fen
      ? { kind: "fen", fen }
      : { kind: "invalid", message: "FEN không hợp lệ" };
  }

  if (/^[a-e]\d{2}$/i.test(text)) {
    return { kind: "eco", code: text.toUpperCase() };
  }

  if (/^\s*\[\w+\s+"/m.test(text)) {
    try {
      const { tree } = parsePgn(text);
      const line = mainline(tree);
      return {
        kind: "pgn",
        moves: line.flatMap((node) => (node.move ? [node.move] : [])),
        fen: line[line.length - 1].fen,
      };
    } catch (error) {
      return {
        kind: "invalid",
        message: error instanceof PgnError ? error.message : "PGN không hợp lệ",
      };
    }
  }

  if (looksLikeMoves(text)) {
    return { kind: "moves", line: parseMoves(input) };
  }
  return { kind: "name", text };
}
