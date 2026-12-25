import { positionStatus, turnOf } from "../chess/position";
import type { Score } from "./score";

export interface EvalLine {
  score: Score;
  depth: number;
  pv: string[];
}

export interface PositionEval {
  lines: EvalLine[];
  best: string | null;
  depth: number;
  multipv: number;
  source: "engine" | "cache" | "rule";
}

export const TERMINAL_DEPTH = 999;

export const satisfies = (
  evaluation: PositionEval | undefined,
  depth: number,
  multipv: number,
) =>
  evaluation !== undefined &&
  evaluation.depth >= depth &&
  evaluation.multipv >= multipv;

export function mergeEval(
  previous: PositionEval | undefined,
  next: PositionEval,
  completed: boolean,
): PositionEval {
  if (!previous) return next;
  if (previous.source === "rule") return previous;
  if (next.depth > previous.depth) return next;
  if (next.depth === previous.depth && next.multipv >= previous.multipv) {
    return next;
  }
  return completed && next.multipv > previous.multipv ? next : previous;
}

export function terminalEval(fen: string): PositionEval | null {
  const status = positionStatus(fen);
  if (!status.checkmate && !status.draw) return null;
  const score: Score = status.checkmate
    ? {
        type: "mate",
        value: 0,
        winner: turnOf(fen) === "white" ? "black" : "white",
      }
    : { type: "cp", value: 0 };
  return {
    lines: [{ score, depth: TERMINAL_DEPTH, pv: [] }],
    best: null,
    depth: TERMINAL_DEPTH,
    multipv: TERMINAL_DEPTH,
    source: "rule",
  };
}
