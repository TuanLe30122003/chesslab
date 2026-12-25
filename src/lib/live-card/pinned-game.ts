import { pathTo } from "../analysis/tree";
import type { WorkbenchState } from "../analysis/workbench-store";
import { moveNumberLabel, positionKey, uciLineToSan } from "../chess/position";
import { judgeMove, VERDICTS, whitePercent } from "../engine/score";
import type { EvalLine, PositionEval } from "../engine/evaluation";
import type { OpeningBook } from "../openings/book";
import { describePath, type PlayedSoFar } from "./summary";

export interface PinnedPosition extends PlayedSoFar {
  board: string;
  white: number | null;
  from: string | null;
  to: string | null;
  opening: string;
  best: string | null;
  bestFrom: string | null;
  bestTo: string | null;
}

export interface PinnedGame {
  page: string;
  flipped: boolean;
  ply: number;
  positions: PinnedPosition[];
}

function bestMove(fen: string, line: EvalLine | null) {
  const uci = line?.pv[0];
  const [san] = uci ? uciLineToSan(fen, [uci]) : [];
  if (!uci || !san) return { best: null, bestFrom: null, bestTo: null };
  return {
    best: `${moveNumberLabel(fen, true)} ${san}`,
    bestFrom: uci.slice(0, 2),
    bestTo: uci.slice(2, 4),
  };
}

export function pinnedGame({
  page,
  state,
  evaluations,
  currentLine,
  book,
}: {
  page: string;
  state: Pick<WorkbenchState, "tree" | "current" | "leaf" | "orientation">;
  evaluations: Record<string, PositionEval>;
  currentLine: EvalLine | null;
  book: OpeningBook | null;
}): PinnedGame {
  const line = pathTo(state.tree, state.leaf);
  const fens = line.map(({ fen }) => fen);
  return {
    page,
    flipped: state.orientation === "black",
    ply: line.findIndex(({ id }) => id === state.current),
    positions: line.map((node, index) => {
      const after = evaluations[positionKey(node.fen)];
      const before = index > 0 && evaluations[positionKey(fens[index - 1])];
      const expected =
        (node.id === state.current ? currentLine : null) ??
        after?.lines[0] ??
        null;
      const score = expected?.score ?? null;
      const verdict =
        node.move && before && after
          ? judgeMove({
              mover: node.move.color,
              before: before.lines[0].score,
              after: after.lines[0].score,
              best: before.best,
              played: node.move.uci,
              inBook: book?.isBookPosition(node.fen) ?? false,
            }).verdict
          : null;
      const found = book?.deepestOpening(fens.slice(0, index + 1));
      return {
        ...describePath({
          path: line.slice(0, index + 1),
          score,
          mark: verdict ? VERDICTS[verdict].mark : "",
        }),
        board: node.fen.split(" ")[0],
        white: score ? whitePercent(score) / 100 : null,
        from: node.move?.from ?? null,
        to: node.move?.to ?? null,
        opening: found ? `${found.opening.eco} ${found.opening.name}` : "",
        ...bestMove(node.fen, expected),
      };
    }),
  };
}
