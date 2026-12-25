import { Chess, type Move } from "chess.js";
import {
  START_FEN,
  toPlayedMove,
  validateFen,
  type PlayedMove,
} from "./position";

export interface ParsedLine {
  moves: PlayedMove[];
  fen: string;
  pending: string | null;
  suggestions: string[];
  error: { token: string; ply: number } | null;
}

const VIETNAMESE_PIECES: Record<string, string> = {
  V: "K",
  H: "Q",
  X: "R",
  T: "B",
  M: "N",
};

export const tokenizeMoves = (input: string) =>
  input
    .replace(/\{[^}]*\}|\([^)]*\)/g, " ")
    .replace(/\b(1-0|0-1|1\/2-1\/2)\b|\*/g, " ")
    .replace(/\d+\s*\.+/g, " ")
    .replace(/[,;|>→]+/g, " ")
    .split(/\s+/)
    .filter(Boolean);

const normalizeToken = (token: string) =>
  token
    .replace(/[!?+#]+$/g, "")
    .replace(/^[0oO]-[0oO]-[0oO]$/, "O-O-O")
    .replace(/^[0oO]-[0oO]$/, "O-O")
    .replace(/^[VHXTM](?=[a-h1-8x])/, (piece) => VIETNAMESE_PIECES[piece])
    .replace(/=?([VHXTM])$/, (_, piece: string) => `=${VIETNAMESE_PIECES[piece]}`);

const loosen = (san: string) => san.replace(/[x+#=:]/g, "");

const capitalize = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1);

function matchMove(token: string, legal: Move[]) {
  const loose = loosen(token);
  const lower = loose.toLowerCase();
  return (
    legal.find((move) => loosen(move.san) === loose) ??
    legal.find((move) => `${move.from}${move.to}${move.promotion ?? ""}` === lower) ??
    legal.find((move) => loosen(move.san) === capitalize(loose)) ??
    legal.find((move) => loosen(move.san).toLowerCase() === lower)
  );
}

function matchOverSpecified(token: string, chess: Chess) {
  const probe = new Chess(chess.fen());
  for (const candidate of [token, capitalize(token)]) {
    try {
      return probe.move(candidate, { strict: false });
    } catch {
      continue;
    }
  }
  return undefined;
}

function suggest(token: string, legal: Move[]) {
  const lower = loosen(token).toLowerCase();
  if (!lower) return [];
  return legal
    .filter(
      (move) =>
        loosen(move.san).toLowerCase().startsWith(lower) ||
        `${move.from}${move.to}`.startsWith(lower),
    )
    .map((move) => move.san);
}

export function parseMoves(input: string, startFen = START_FEN): ParsedLine {
  const chess = new Chess(startFen);
  const tokens = tokenizeMoves(input);
  const moves: PlayedMove[] = [];
  const stillTyping = !/\s$/.test(input);

  for (const [index, raw] of tokens.entries()) {
    const token = normalizeToken(raw);
    const legal = chess.moves({ verbose: true });
    const move = matchMove(token, legal) ?? matchOverSpecified(token, chess);
    if (move) {
      const applied = chess.move({
        from: move.from,
        to: move.to,
        promotion: move.promotion,
      });
      moves.push(toPlayedMove(applied));
      continue;
    }
    const isLast = index === tokens.length - 1;
    const suggestions = isLast && stillTyping ? suggest(token, legal) : [];
    return {
      moves,
      fen: chess.fen(),
      pending: suggestions.length > 0 ? raw : null,
      suggestions,
      error: suggestions.length > 0 ? null : { token: raw, ply: moves.length },
    };
  }

  return { moves, fen: chess.fen(), pending: null, suggestions: [], error: null };
}

export function looksLikeMoves(input: string) {
  const [first] = tokenizeMoves(input);
  if (!first) return false;
  const token = normalizeToken(first);
  const legal = new Chess().moves({ verbose: true });
  if (matchMove(token, legal)) return true;
  return /^\s*1\s*\./.test(input);
}

const sanCache = new Map<string, PlayedMove[]>();

export function lineFromSans(sans: string): PlayedMove[] {
  const cached = sanCache.get(sans);
  if (cached) return cached;
  const chess = new Chess();
  const moves = sans
    .split(" ")
    .filter(Boolean)
    .map((san) => toPlayedMove(chess.move(san)));
  sanCache.set(sans, moves);
  return moves;
}

export function finalFen(sans: string, fen: string): string | null {
  if (!sans) return validateFen(fen);
  try {
    return lineFromSans(sans).at(-1)?.fen ?? null;
  } catch {
    return null;
  }
}
