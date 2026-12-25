import type { Side } from "../chess/position";
import type { Score } from "./score";

export interface InfoLine {
  depth: number;
  multipv: number;
  score: Score;
  bound: boolean;
  nps: number;
  pv: string[];
}

export function parseInfo(line: string, turn: Side): InfoLine | null {
  if (!line.startsWith("info ") || !line.includes(" pv ")) return null;
  const tokens = line.split(/\s+/);
  const read = (key: string) => {
    const index = tokens.indexOf(key);
    return index === -1 ? undefined : tokens[index + 1];
  };

  const scoreIndex = tokens.indexOf("score");
  if (scoreIndex === -1) return null;
  const kind = tokens[scoreIndex + 1];
  const raw = Number(tokens[scoreIndex + 2]);
  if ((kind !== "cp" && kind !== "mate") || Number.isNaN(raw)) return null;

  const value = turn === "white" ? raw : -raw;
  return {
    depth: Number(read("depth") ?? 0),
    multipv: Number(read("multipv") ?? 1),
    score: { type: kind, value: value === 0 ? 0 : value },
    bound: tokens.includes("lowerbound") || tokens.includes("upperbound"),
    nps: Number(read("nps") ?? 0),
    pv: tokens.slice(tokens.indexOf("pv") + 1),
  };
}

export function parseBestMove(line: string): string | null | undefined {
  if (!line.startsWith("bestmove")) return undefined;
  const move = line.split(/\s+/)[1];
  return !move || move === "(none)" ? null : move;
}
