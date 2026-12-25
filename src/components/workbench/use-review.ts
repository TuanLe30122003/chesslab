import { useMemo } from "react";
import { useBook } from "@/hooks/use-book";
import type { TreeNode } from "@/lib/analysis/tree";
import { positionKey } from "@/lib/chess/position";
import type { EvalLine, PositionEval } from "@/lib/engine/evaluation";
import { judgeMove, type Judgement, type Score } from "@/lib/engine/score";
import { useEngineStore, type EngineState } from "@/lib/engine/store";
import type { OpeningBook } from "@/lib/openings/book";
import { useWorkbench } from "./context";

export interface Review {
  before: PositionEval;
  after: PositionEval;
  judgement: Judgement;
}

export function reviewMove(
  node: TreeNode,
  parentFen: string,
  evaluations: Record<string, PositionEval>,
  book: OpeningBook | null,
): Review | null {
  const before = evaluations[positionKey(parentFen)];
  const after = evaluations[positionKey(node.fen)];
  if (!node.move || !before || !after) return null;
  return {
    before,
    after,
    judgement: judgeMove({
      mover: node.move.color,
      before: before.lines[0].score,
      after: after.lines[0].score,
      best: before.best,
      played: node.move.uci,
      inBook: book?.isBookPosition(node.fen) ?? false,
    }),
  };
}

export function useReview(nodeId: string): Review | null {
  const { book } = useBook();
  const node = useWorkbench((state) => state.tree.nodes[nodeId]);
  const parentFen = useWorkbench((state) => {
    const parent = state.tree.nodes[nodeId]?.parent;
    return parent ? state.tree.nodes[parent].fen : null;
  });
  const before = useEngineStore((state) =>
    parentFen ? state.evaluations[positionKey(parentFen)] : undefined,
  );
  const after = useEngineStore((state) =>
    node ? state.evaluations[positionKey(node.fen)] : undefined,
  );

  return useMemo(() => {
    if (!node || !parentFen || !before || !after) return null;
    return reviewMove(
      node,
      parentFen,
      { [positionKey(parentFen)]: before, [positionKey(node.fen)]: after },
      book,
    );
  }, [after, before, book, node, parentFen]);
}

export function bestLine(
  { evaluations, live }: Pick<EngineState, "evaluations" | "live">,
  key: string,
): EvalLine | null {
  const stored = evaluations[key];
  if (live?.key === key && live.depth >= (stored?.depth ?? 0)) {
    return live.lines[0];
  }
  return stored?.lines[0] ?? null;
}

export function useCurrentScore(): Score | null {
  const key = useWorkbench((state) =>
    positionKey(state.tree.nodes[state.current].fen),
  );
  return useEngineStore((state) => bestLine(state, key)?.score ?? null);
}
