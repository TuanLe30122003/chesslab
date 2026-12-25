"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MiniBoard } from "@/components/board/mini-board";
import {
  analysisStore,
  restoreAnalysis,
} from "@/lib/analysis/analysis-session";
import { pathTo } from "@/lib/analysis/tree";
import { formatLine, type Side } from "@/lib/chess/position";

interface Preview {
  fen: string;
  orientation: Side;
  line: string;
}

export function ResumeAnalysis() {
  const [preview, setPreview] = useState<Preview | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      restoreAnalysis();
      const { tree, current, orientation } = analysisStore.getState();
      const line = pathTo(tree, current).flatMap((node) =>
        node.move ? [node.move.san] : [],
      );
      setPreview(
        line.length === 0
          ? null
          : {
              fen: tree.nodes[current].fen,
              orientation,
              line: formatLine(line, tree.nodes[tree.root].fen),
            },
      );
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  if (!preview) return null;
  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold">Phân tích đang dở</h2>
      <Link
        href="/analysis"
        className="flex items-center gap-4 rounded-md outline-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring"
      >
        <MiniBoard
          fen={preview.fen}
          orientation={preview.orientation}
          label="Thế cờ đang phân tích"
          className="w-24 shrink-0"
        />
        <span className="line-clamp-3 min-w-0 text-sm">{preview.line}</span>
      </Link>
    </section>
  );
}
