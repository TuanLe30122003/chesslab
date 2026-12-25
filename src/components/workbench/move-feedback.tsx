"use client";

import {
  BookOpen,
  Check,
  CircleAlert,
  CircleX,
  Star,
  TriangleAlert,
} from "lucide-react";
import { moveNumberLabel, uciLineToSan } from "@/lib/chess/position";
import {
  formatScore,
  swing,
  VERDICTS,
  type Verdict,
} from "@/lib/engine/score";
import { useEngineStore } from "@/lib/engine/store";
import { cn } from "@/lib/utils";
import { useWorkbench } from "./context";
import { useReview } from "./use-review";

export const VERDICT_STYLES: Record<
  Verdict,
  { icon: typeof Check; className: string }
> = {
  book: { icon: BookOpen, className: "text-book" },
  best: { icon: Star, className: "text-primary" },
  good: { icon: Check, className: "text-primary" },
  inaccuracy: { icon: CircleAlert, className: "text-inaccuracy" },
  mistake: { icon: TriangleAlert, className: "text-mistake" },
  blunder: { icon: CircleX, className: "text-blunder" },
};

export function MoveFeedback({ compact = false }: { compact?: boolean }) {
  const current = useWorkbench((state) => state.current);
  const node = useWorkbench((state) => state.tree.nodes[state.current]);
  const parentFen = useWorkbench((state) =>
    node.parent ? state.tree.nodes[node.parent].fen : null,
  );
  const enabled = useEngineStore((state) => state.enabled);
  const review = useReview(current);

  if (!node.move || !parentFen) {
    if (compact) return null;
    return (
      <p className="border-b px-3 py-2 text-[13px] text-muted-foreground">
        Đi một nước cho bên nào cũng được, Stockfish sẽ chấm nước đó.
      </p>
    );
  }
  if (!enabled) return null;

  const label = `${moveNumberLabel(parentFen, true)} ${node.move.san}`;
  if (!review) {
    return (
      <p
        className={cn(
          "shrink-0 border-b px-3 text-[13px] text-muted-foreground",
          compact ? "flex h-9 items-center" : "py-2",
        )}
      >
        Đang chấm {label}…
      </p>
    );
  }

  const { verdict } = review.judgement;
  const { icon: Icon, className } = VERDICT_STYLES[verdict];
  const before = review.before.lines[0].score;
  const after = review.after.lines[0].score;
  const delta = swing(before, after);
  const best =
    review.before.best && review.before.best !== node.move.uci
      ? uciLineToSan(parentFen, [review.before.best])[0]
      : null;

  if (compact) {
    return (
      <p
        data-testid="move-feedback"
        data-verdict={verdict}
        className="flex h-9 shrink-0 items-center gap-1.5 border-b px-3 text-[13px] whitespace-nowrap"
      >
        <Icon className={cn("size-4 shrink-0", className)} aria-hidden />
        <span className="font-semibold">{label}</span>
        <span className={className}>{VERDICTS[verdict].label}</span>
        {best ? (
          <span className="truncate text-muted-foreground">
            Tốt nhất là{" "}
            <span className="font-medium text-foreground">{best}</span>
          </span>
        ) : (
          <span className="tabular truncate text-muted-foreground">
            {formatScore(before)} → {formatScore(after)}
          </span>
        )}
      </p>
    );
  }

  return (
    <div
      data-testid="move-feedback"
      data-verdict={verdict}
      className="flex items-start gap-2.5 border-b px-3 py-2 text-[13px]"
    >
      <Icon className={cn("mt-0.5 size-4 shrink-0", className)} aria-hidden />
      <div className="min-w-0">
        <p>
          <span className="font-semibold">{label}</span>{" "}
          <span className={className}>{VERDICTS[verdict].label}</span>
        </p>
        <p className="tabular text-muted-foreground">
          {formatScore(before)} → {formatScore(after)}
          {delta && ` (${delta})`}
          {best && (
            <>
              {" · "}Tốt nhất là{" "}
              <span className="font-medium text-foreground">{best}</span>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
