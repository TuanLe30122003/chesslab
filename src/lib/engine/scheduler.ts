import { positionKey } from "../chess/position";
import { satisfies, type PositionEval } from "./evaluation";
import { PICK_DEPTH, pickKey, type LevelPick } from "./strength";

export const SURVEY_DEPTH = 14;

export interface Task {
  fen: string;
  key: string;
  depth: number;
  multipv: number;
  elo: number | null;
  purpose: "current" | "pick" | "survey" | "deepen";
}

export interface ScheduleInput {
  current: string;
  line: string[];
  evaluations: Record<string, PositionEval>;
  depth: number;
  multipv: number;
  elo: number | null;
  picks: Record<string, LevelPick>;
  surveyAllowed: boolean;
}

export function nextTask(input: ScheduleInput): Task | null {
  const { current, line, evaluations, depth, multipv, elo, picks } = input;
  const surveyDepth = Math.min(SURVEY_DEPTH, depth);
  const key = positionKey(current);

  if (!satisfies(evaluations[key], surveyDepth, 1)) {
    return {
      fen: current,
      key,
      depth: surveyDepth,
      multipv,
      elo: null,
      purpose: "current",
    };
  }

  if (elo !== null && evaluations[key].source !== "rule") {
    const pick = picks[pickKey(key, elo)];
    if (!pick) {
      return {
        fen: current,
        key,
        depth: PICK_DEPTH,
        multipv: 1,
        elo,
        purpose: "pick",
      };
    }
    const after = positionKey(pick.fen);
    if (
      !evaluations[key].lines.some(({ pv }) => pv[0] === pick.uci) &&
      !satisfies(evaluations[after], surveyDepth, 1)
    ) {
      return {
        fen: pick.fen,
        key: after,
        depth: surveyDepth,
        multipv: 1,
        elo: null,
        purpose: "survey",
      };
    }
  }

  if (input.surveyAllowed) {
    const at = Math.max(0, line.indexOf(current));
    const waiting = line
      .map((fen, index) => ({ fen, distance: Math.abs(index - at) }))
      .filter(
        ({ fen }) => !satisfies(evaluations[positionKey(fen)], surveyDepth, 1),
      )
      .sort((a, b) => a.distance - b.distance)[0];
    if (waiting) {
      return {
        fen: waiting.fen,
        key: positionKey(waiting.fen),
        depth: surveyDepth,
        multipv: 1,
        elo: null,
        purpose: "survey",
      };
    }
  }

  if (!satisfies(evaluations[key], depth, multipv)) {
    return { fen: current, key, depth, multipv, elo: null, purpose: "deepen" };
  }
  return null;
}
