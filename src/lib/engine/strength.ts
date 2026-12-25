import { positionKey, turnOf } from "../chess/position";
import type { PositionEval } from "./evaluation";
import type { Score } from "./score";

export const ELO_RANGE = { min: 1320, max: 3190 } as const;
export const ELO_PRESETS = [1400, 1600, 1800, 2000, 2400] as const;
export const PICK_DEPTH = 12;

export interface LevelPick {
  uci: string;
  fen: string;
}

export const pickKey = (key: string, elo: number) => `${key}|${elo}`;

export function pickScore(
  pick: LevelPick,
  before: PositionEval | undefined,
  evaluations: Record<string, PositionEval>,
): Score | null {
  const line = before?.lines.find(({ pv }) => pv[0] === pick.uci);
  return (
    line?.score ?? evaluations[positionKey(pick.fen)]?.lines[0].score ?? null
  );
}

export function behindBest(fen: string, best: Score, played: Score) {
  if (best.type !== "cp" || played.type !== "cp") return null;
  const sign = turnOf(fen) === "white" ? 1 : -1;
  return Math.max(0, sign * (best.value - played.value));
}
