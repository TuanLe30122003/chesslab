"use client";

import { useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { useReorder } from "@/hooks/use-reorder";
import { moveNumberLabel, positionStatus } from "@/lib/chess/position";
import { VERDICTS } from "@/lib/engine/score";
import { requestLines, useEngineStore } from "@/lib/engine/store";
import { TOP_MOVE_COUNT, topMoves } from "@/lib/engine/top-moves";
import { cn } from "@/lib/utils";
import { useWorkbench } from "./context";
import { VERDICT_STYLES } from "./move-feedback";
import { ScoreBadge } from "./score-badge";
import { useCurrentLines } from "./use-current-lines";

const Message = ({ children }: { children: React.ReactNode }) => (
  <div className="space-y-3 p-3 text-[13px] text-muted-foreground">
    {children}
  </div>
);

export function TopMovesPanel() {
  const enabled = useEngineStore((state) => state.enabled);
  const failed = useEngineStore((state) => state.status === "error");
  const configure = useEngineStore((state) => state.configure);
  const playUciLine = useWorkbench((state) => state.playUciLine);
  const { fen, lines, depth, terminal, complete } =
    useCurrentLines(TOP_MOVE_COUNT);
  const signature = JSON.stringify(lines);
  const moves = useMemo(
    () => topMoves(fen, JSON.parse(signature)),
    [fen, signature],
  );

  const list = useReorder<HTMLOListElement>(
    fen,
    moves.map(({ uci }) => uci).join(" "),
  );

  useEffect(() => requestLines(TOP_MOVE_COUNT), []);

  if (!enabled) {
    return (
      <Message>
        <p>Cần bật Stockfish để tìm các nước tốt nhất.</p>
        <Button size="sm" onClick={() => configure({ enabled: true })}>
          Bật Stockfish
        </Button>
      </Message>
    );
  }
  if (failed) return <Message>Stockfish đang gặp lỗi nên chưa tính được.</Message>;
  if (terminal) {
    return <Message>Ván cờ đã kết thúc, không còn nước để đi.</Message>;
  }

  const { turn, dests } = positionStatus(fen);
  const legal = [...dests.values()].reduce((sum, to) => sum + to.length, 0);
  const expected = Math.min(TOP_MOVE_COUNT, legal);

  return (
    <div data-testid="top-moves" data-complete={complete}>
      <p className="tabular flex justify-between gap-3 border-b px-3 py-2 text-[13px] text-muted-foreground">
        <span>
          Đến lượt{" "}
          <span className="font-medium text-foreground">
            {turn === "white" ? "Trắng" : "Đen"}
          </span>
        </span>
        <span>
          {complete ? `Độ sâu ${depth}` : `Đang tính, độ sâu ${depth}`}
        </span>
      </p>
      <ol ref={list} aria-label="Các nước tốt nhất" className="relative">
        {moves.map((move, index) => {
          const { icon: Icon, className } = VERDICT_STYLES[move.verdict];
          return (
            <li key={move.uci} data-key={move.uci} className="border-b bg-panel">
              <button
                type="button"
                className="flex w-full items-start gap-3 px-3 py-2 text-left outline-none hover:bg-accent active:bg-accent focus-visible:bg-accent focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset"
                onClick={() => playUciLine([move.uci])}
              >
                <span className="tabular w-3 shrink-0 text-[13px] leading-5 text-muted-foreground">
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-2 text-[13px] leading-5">
                    <span className="text-sm font-semibold">
                      {moveNumberLabel(fen, true)} {move.san}
                    </span>
                    <span
                      className={cn("inline-flex items-center gap-1", className)}
                    >
                      <Icon className="size-3.5" aria-hidden />
                      {VERDICTS[move.verdict].label}
                    </span>
                    {index > 0 && move.behind !== null && (
                      <span className="tabular text-muted-foreground">
                        {move.behind < 1
                          ? "Ngang nước đầu"
                          : `Kém ${(move.behind / 100).toFixed(2)}`}
                      </span>
                    )}
                  </span>
                  {move.continuation.length > 0 && (
                    <span className="block truncate text-xs leading-5 text-muted-foreground">
                      Tiếp theo: {move.continuation.join(" ")}
                    </span>
                  )}
                </span>
                <ScoreBadge score={move.score} />
              </button>
            </li>
          );
        })}
        {Array.from({ length: Math.max(0, expected - moves.length) }, (_, index) => (
          <li
            key={`waiting-${index}`}
            aria-hidden
            className="flex h-14.25 items-center gap-3 border-b px-3"
          >
            <span className="h-3 w-3 rounded bg-muted" />
            <span className="h-3 flex-1 rounded bg-muted" />
            <span className="h-5 w-12 rounded bg-muted" />
          </li>
        ))}
      </ol>
      {complete && moves.length < TOP_MOVE_COUNT && (
        <p className="px-3 py-2 text-[13px] text-muted-foreground">
          Thế cờ này chỉ có {moves.length} nước hợp lệ.
        </p>
      )}
    </div>
  );
}
