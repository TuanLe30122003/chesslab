"use client";

import { ChevronDown, Cpu } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { moveNumberLabel, uciLineToSan } from "@/lib/chess/position";
import type { EvalLine } from "@/lib/engine/evaluation";
import { describeScore, formatScore } from "@/lib/engine/score";
import { retryEngine, useEngineStore } from "@/lib/engine/store";
import { cn } from "@/lib/utils";
import { useWorkbench } from "./context";
import { EngineSettings } from "./engine-settings";
import { LevelPick } from "./level-pick";
import { ScoreBadge } from "./score-badge";
import { useCurrentLines } from "./use-current-lines";

function VariationRow({ line, fen }: { line: EvalLine; fen: string }) {
  const playUciLine = useWorkbench((state) => state.playUciLine);
  const pv = line.pv.join(" ");
  const moves = useMemo(() => {
    const [, turn, , , , fullmove] = fen.split(" ");
    const offset = turn === "b" ? 1 : 0;
    return uciLineToSan(fen, pv.split(" "), 12).map((san, index) => {
      const ply = offset + index;
      const number = Number(fullmove) + Math.floor(ply / 2);
      const prefix =
        ply % 2 === 0 ? `${number}. ` : index === 0 ? `${number}... ` : "";
      return `${prefix}${san}`;
    });
  }, [fen, pv]);

  return (
    <li className="flex items-baseline gap-2 px-3 py-1 pointer-coarse:py-0">
      <ScoreBadge score={line.score} />
      <span className="flex min-w-0 flex-1 gap-x-1 overflow-hidden text-[13px] whitespace-nowrap">
        {moves.map((label, index) => (
          <button
            key={`${index}-${label}`}
            type="button"
            className={cn(
              "shrink-0 rounded px-0.5 text-muted-foreground outline-none pointer-coarse:py-2 hover:bg-accent hover:text-foreground focus-visible:ring-1 focus-visible:ring-ring",
              index === 0 && "font-semibold text-foreground",
            )}
            onClick={() => playUciLine(line.pv.slice(0, index + 1))}
          >
            {label}
          </button>
        ))}
      </span>
    </li>
  );
}

export function EnginePanel({ compact = false }: { compact?: boolean }) {
  const enabled = useEngineStore((state) => state.enabled);
  const status = useEngineStore((state) => state.status);
  const error = useEngineStore((state) => state.error);
  const multipv = useEngineStore((state) => state.multipv);
  const elo = useEngineStore((state) => state.elo);
  const target = useEngineStore((state) => state.depth);
  const surveying = useEngineStore((state) => state.surveying);
  const configure = useEngineStore((state) => state.configure);

  const { fen, lines, depth, live, cached, terminal } =
    useCurrentLines(multipv);
  const score = lines[0]?.score;
  const [opened, setOpened] = useState(false);
  const full = !compact || opened;
  const running = enabled && !terminal && status !== "error";
  const rows = full ? lines : lines.slice(0, 1);

  let caption = "Đang tắt";
  if (enabled) {
    if (status === "error") caption = "Engine gặp lỗi";
    else if (terminal) caption = "Ván cờ đã kết thúc";
    else if (!score) caption = "Đang khởi động…";
    else {
      const parts = [`Độ sâu ${depth}/${target}`];
      if (live && live.nps > 0) {
        parts.push(`${(live.nps / 1_000_000).toFixed(1)} triệu nút/giây`);
      }
      if (cached) parts.push("từ bộ nhớ đệm");
      if (surveying) parts.push("đang chấm các nước còn lại");
      caption = parts.join(" · ");
    }
  }

  return (
    <section aria-label="Stockfish" className="shrink-0 border-b">
      <header
        className={cn(
          "flex items-center gap-3 px-3",
          compact ? "h-11" : "py-2",
        )}
      >
        {enabled && score ? (
          <ScoreBadge score={score} large />
        ) : (
          <Cpu className="size-5 text-muted-foreground" aria-hidden />
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium" data-testid="engine-verdict">
            {enabled && score ? describeScore(score) : "Stockfish 19"}
          </p>
          <p
            className="tabular truncate text-xs text-muted-foreground"
            data-testid="engine-caption"
          >
            {caption}
          </p>
        </div>
        <EngineSettings sheet={compact} />
        <Switch
          checked={enabled}
          onCheckedChange={(value) => configure({ enabled: value })}
          aria-label="Bật Stockfish"
        />
      </header>
      {enabled && status === "error" && (
        <div className="space-y-2 px-3 pb-3 text-sm">
          <p className="text-destructive">{error}</p>
          <Button size="sm" variant="secondary" onClick={retryEngine}>
            Thử khởi động lại
          </Button>
        </div>
      )}
      {running && (
        <div className="flex items-start">
          <div className="min-w-0 flex-1">
            {elo !== null && <LevelPick elo={elo} />}
            {(full || elo === null) && (
              <ol
                aria-label="Biến thể tốt nhất"
                className={compact ? "min-h-9" : "pb-2"}
                style={{
                  minHeight: compact
                    ? undefined
                    : `${multipv * 1.75 + 0.5}rem`,
                }}
              >
                {rows.map((line, index) => (
                  <VariationRow key={index} line={line} fen={fen} />
                ))}
              </ol>
            )}
          </div>
          {compact && (
            <button
              type="button"
              aria-label={opened ? "Thu gọn biến thể" : "Xem đủ biến thể"}
              aria-expanded={opened}
              onClick={() => setOpened(!opened)}
              className="relative grid h-9 w-11 shrink-0 place-items-center text-muted-foreground outline-none after:absolute after:-inset-y-1 after:inset-x-0 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
            >
              <ChevronDown
                aria-hidden
                className={cn(
                  "size-4 transition-transform duration-200",
                  opened && "rotate-180",
                )}
              />
            </button>
          )}
        </div>
      )}
      <span className="sr-only">
        {moveNumberLabel(fen, true)} {score ? formatScore(score) : ""}
      </span>
    </section>
  );
}
