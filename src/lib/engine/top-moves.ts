import { turnOf, uciLineToSan } from "../chess/position";
import type { EvalLine } from "./evaluation";
import { judgeMove, type Score, type Verdict } from "./score";

export const TOP_MOVE_COUNT = 5;

const CONTINUATION = 7;

export interface TopMove {
  uci: string;
  san: string;
  score: Score;
  verdict: Verdict;
  behind: number | null;
  continuation: string[];
}

export function topMoves(fen: string, lines: EvalLine[]): TopMove[] {
  const mover = turnOf(fen);
  const sign = mover === "white" ? 1 : -1;
  const best = lines[0];
  const distinct = lines.filter(
    ({ pv }, index) => lines.findIndex((line) => line.pv[0] === pv[0]) === index,
  );

  return distinct.slice(0, TOP_MOVE_COUNT).flatMap(({ score, pv }) => {
    const [san, ...continuation] = uciLineToSan(fen, pv, CONTINUATION);
    if (!san) return [];
    return [
      {
        uci: pv[0],
        san,
        score,
        verdict: judgeMove({
          mover,
          before: best.score,
          after: score,
          best: best.pv[0],
          played: pv[0],
          inBook: false,
        }).verdict,
        behind:
          best.score.type === "cp" && score.type === "cp"
            ? Math.max(0, sign * (best.score.value - score.value))
            : null,
        continuation,
      },
    ];
  });
}
