import { positionKey } from "../chess/position";
import { satisfies, type PositionEval } from "./evaluation";

export const SURVEY_DEPTH = 14;

export interface Task {
  fen: string;
  key: string;
  depth: number;
  multipv: number;
  purpose: "current" | "survey" | "deepen";
}

export interface ScheduleInput {
  current: string;
  line: string[];
  evaluations: Record<string, PositionEval>;
  depth: number;
  multipv: number;
  surveyAllowed: boolean;
}

export function nextTask(input: ScheduleInput): Task | null {
  const { current, line, evaluations, depth, multipv } = input;
  const surveyDepth = Math.min(SURVEY_DEPTH, depth);
  const key = positionKey(current);

  if (!satisfies(evaluations[key], surveyDepth, 1)) {
    return { fen: current, key, depth: surveyDepth, multipv, purpose: "current" };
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
        purpose: "survey",
      };
    }
  }

  if (!satisfies(evaluations[key], depth, multipv)) {
    return { fen: current, key, depth, multipv, purpose: "deepen" };
  }
  return null;
}
