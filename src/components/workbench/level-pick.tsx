"use client";

import { RefreshCw } from "lucide-react";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import {
  moveNumberLabel,
  positionKey,
  turnOf,
  uciLineToSan,
} from "@/lib/chess/position";
import { judgeMove, VERDICTS } from "@/lib/engine/score";
import { pickAgain, useEngineStore } from "@/lib/engine/store";
import { behindBest, pickKey, pickScore } from "@/lib/engine/strength";
import { cn } from "@/lib/utils";
import { useWorkbench } from "./context";
import { VERDICT_STYLES } from "./move-feedback";

export function LevelPick({ elo }: { elo: number }) {
  const fen = useWorkbench((state) => state.tree.nodes[state.current].fen);
  const playUciLine = useWorkbench((state) => state.playUciLine);
  const key = positionKey(fen);
  const pick = useEngineStore((state) => state.picks[pickKey(key, elo)]);
  const before = useEngineStore((state) => state.evaluations[key]);
  const played = useEngineStore((state) =>
    pick ? pickScore(pick, before, state.evaluations) : null,
  );
  const san = useMemo(
    () => (pick ? uciLineToSan(fen, [pick.uci])[0] : null),
    [fen, pick],
  );

  const best = before?.lines[0];
  const verdict =
    pick && best && played
      ? judgeMove({
          mover: turnOf(fen),
          before: best.score,
          after: played,
          best: best.pv[0],
          played: pick.uci,
          inBook: false,
        }).verdict
      : null;
  const behind = best && played ? behindBest(fen, best.score, played) : null;

  return (
    <div
      data-testid="level-pick"
      data-move={pick?.uci}
      className="flex items-center gap-2 px-3 pb-1 text-[13px]"
    >
      <span className="tabular inline-flex h-5 min-w-12 shrink-0 items-center justify-center rounded-[4px] bg-level/15 px-1 font-mono text-xs font-semibold text-level ring-1 ring-level/40">
        {elo}
      </span>
      <span className="flex min-w-0 flex-1 items-baseline gap-2 truncate">
        {pick && san ? (
          <>
            <button
              type="button"
              className="shrink-0 rounded px-0.5 font-semibold outline-none pointer-coarse:py-2 hover:bg-accent focus-visible:ring-1 focus-visible:ring-ring"
              onClick={() => playUciLine([pick.uci])}
            >
              {moveNumberLabel(fen, true)} {san}
            </button>
            {verdict && (
              <span className={cn("truncate", VERDICT_STYLES[verdict].className)}>
                {VERDICTS[verdict].label}
              </span>
            )}
            {verdict !== "best" && behind !== null && behind >= 1 && (
              <span className="tabular shrink-0 text-muted-foreground">
                kém {(behind / 100).toFixed(2)}
              </span>
            )}
          </>
        ) : (
          <span className="text-muted-foreground">Đang chọn nước…</span>
        )}
      </span>
      <Button
        variant="ghost"
        size="sm"
        className="text-muted-foreground"
        title="Chọn lại"
        disabled={!pick}
        onClick={pickAgain}
      >
        <RefreshCw aria-hidden />
        <span className="max-lg:sr-only">Chọn lại</span>
      </Button>
    </div>
  );
}
