"use client";

import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useMemo } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCurrentOpening } from "@/components/workbench/book-panel";
import { usePathFens, useWorkbench } from "@/components/workbench/context";
import { pathTo } from "@/lib/analysis/tree";
import { resolveStrategy } from "@/lib/openings/guides";
import { useShallow } from "zustand/react/shallow";
import {
  EndgamePhase,
  MiddlegamePhase,
  OpeningPhase,
  SourceNote,
} from "./strategy-sections";

const PHASES = [
  { value: "opening", label: "Khai cuộc", Phase: OpeningPhase },
  { value: "middlegame", label: "Trung cuộc", Phase: MiddlegamePhase },
  { value: "endgame", label: "Tàn cuộc", Phase: EndgamePhase },
];

export function StrategyPanelContent() {
  const fens = usePathFens();
  const sans = useWorkbench(
    useShallow((state) =>
      pathTo(state.tree, state.current).flatMap((node) =>
        node.move ? [node.move.san] : [],
      ),
    ),
  );
  const side = useWorkbench((state) => state.orientation);
  const found = useCurrentOpening();
  const { guide, content, title } = useMemo(
    () => resolveStrategy(fens, sans, found?.opening ?? null),
    [fens, found, sans],
  );

  if (sans.length === 0) {
    return (
      <p className="p-4 text-sm text-muted-foreground">
        Đi vài nước đầu để xem kế hoạch khai cuộc, trung cuộc và tàn cuộc.
      </p>
    );
  }

  return (
    <div className="space-y-4 p-3" data-testid="strategy-panel">
      <div>
        <h3 className="font-semibold">{title}</h3>
        <p className="mt-1 text-sm leading-relaxed text-foreground/85">
          {content.summary}
        </p>
        {guide && (
          <Link
            href={`/openings/${guide.id}`}
            className="mt-1.5 inline-flex items-center gap-1 text-[13px] text-primary hover:underline"
          >
            Xem trang đầy đủ
            <ArrowUpRight className="size-3.5" aria-hidden />
          </Link>
        )}
      </div>
      <Tabs defaultValue="opening" className="gap-4">
        <TabsList className="w-full">
          {PHASES.map(({ value, label }) => (
            <TabsTrigger key={value} value={value}>
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        {PHASES.map(({ value, Phase }) => (
          <TabsContent key={value} value={value}>
            <Phase content={content} side={side} />
          </TabsContent>
        ))}
      </Tabs>
      <SourceNote
        inherited={
          guide
            ? undefined
            : "Khai cuộc này chưa có bài riêng, nên đây là nguyên tắc chung của cả nhóm."
        }
      />
    </div>
  );
}
