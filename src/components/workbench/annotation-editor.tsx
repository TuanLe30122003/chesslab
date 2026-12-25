"use client";

import { Eraser, PencilLine } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  ARROW_COLORS,
  MARK_LABELS,
  SQUARE_COLORS,
} from "@/components/board/colors";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useMediaQuery } from "@/hooks/use-media-query";
import { setPen, usePen } from "@/lib/analysis/pen";
import { GLYPHS, MARK_COLORS } from "@/lib/analysis/tree";
import { moveNumberLabel } from "@/lib/chess/position";
import { cn } from "@/lib/utils";
import { useWorkbench } from "./context";

const GLYPH_LABELS: Record<(typeof GLYPHS)[number], string> = {
  "!!": "Nước tuyệt hay",
  "!": "Nước hay",
  "!?": "Đáng chú ý",
  "?!": "Đáng ngờ",
  "?": "Nước kém",
  "??": "Sai lầm lớn",
};

const MARK_KEYS: Record<(typeof MARK_COLORS)[number], string> = {
  green: "chuột phải",
  red: "Shift",
  blue: "Alt",
  yellow: "Shift+Alt",
};

function CommentEditor({ nodeId }: { nodeId: string }) {
  const saved = useWorkbench((state) => state.tree.nodes[nodeId]?.comment ?? "");
  const annotate = useWorkbench((state) => state.annotate);
  const [draft, setDraft] = useState(saved);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latest = useRef(saved);

  const commit = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (latest.current !== saved) annotate({ comment: latest.current }, nodeId);
  };

  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current);
        annotate({ comment: latest.current }, nodeId);
      }
    },
    [annotate, nodeId],
  );

  return (
    <Textarea
      value={draft}
      aria-label="Ghi chú cho nước đi"
      placeholder="Ý tưởng, kế hoạch, điều cần nhớ ở thế cờ này…"
      className="min-h-28 resize-y text-sm"
      onChange={(event) => {
        setDraft(event.target.value);
        latest.current = event.target.value;
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(commit, 700);
      }}
      onBlur={commit}
    />
  );
}

function TouchPen() {
  const pen = usePen((state) => state.pen);

  useEffect(() => () => setPen(null), []);

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1">
        <Button
          variant={pen ? "default" : "secondary"}
          aria-pressed={pen !== null}
          onClick={() => setPen(pen ? null : "green")}
          className="mr-2"
        >
          <PencilLine aria-hidden /> {pen ? "Vẽ xong" : "Vẽ"}
        </Button>
        {MARK_COLORS.map((color) => (
          <button
            key={color}
            type="button"
            aria-label={`Vẽ màu ${MARK_LABELS[color].toLowerCase()}`}
            aria-pressed={pen === color}
            onClick={() => setPen(color)}
            className="grid size-11 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span
              className={cn(
                "size-6 rounded-full ring-offset-2 ring-offset-panel transition-shadow",
                pen === color && "ring-2 ring-foreground",
              )}
              style={{ backgroundColor: ARROW_COLORS[color] }}
            />
          </button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        {pen
          ? "Kéo trên bàn cờ để vẽ mũi tên, chạm một ô để tô màu. Vẽ lại lần nữa để xóa."
          : "Bật Vẽ để kẻ mũi tên và tô ô bằng ngón tay."}
      </p>
    </div>
  );
}

function MouseGuide() {
  return (
    <>
      <p className="mb-2 text-xs text-muted-foreground">
        Kéo chuột phải để vẽ mũi tên, bấm chuột phải để tô ô. Giữ phím để đổi
        màu:
      </p>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {MARK_COLORS.map((color) => (
          <li key={color} className="flex items-center gap-1.5">
            <span
              aria-hidden
              className={cn("size-3 rounded-[3px]")}
              style={{ backgroundColor: SQUARE_COLORS[color] }}
            />
            {MARK_LABELS[color]}: {MARK_KEYS[color]}
          </li>
        ))}
      </ul>
    </>
  );
}

export function AnnotationEditor() {
  const touch = useMediaQuery("(pointer: coarse)");
  const node = useWorkbench((state) => state.tree.nodes[state.current]);
  const parentFen = useWorkbench((state) =>
    node.parent ? state.tree.nodes[node.parent].fen : null,
  );
  const annotate = useWorkbench((state) => state.annotate);
  const clearMarks = useWorkbench((state) => state.clearMarks);
  const marks = node.arrows.length + Object.keys(node.squares).length;

  return (
    <div className="space-y-4 p-3">
      <div>
        <p className="mb-2 text-[13px] text-muted-foreground">
          Ghi chú cho{" "}
          <span className="font-semibold text-foreground">
            {node.move && parentFen
              ? `${moveNumberLabel(parentFen, true)} ${node.move.san}`
              : "thế cờ ban đầu"}
          </span>
        </p>
        <CommentEditor key={node.id} nodeId={node.id} />
      </div>
      {node.move && (
        <div>
          <p className="mb-2 text-[13px] text-muted-foreground">Ký hiệu</p>
          <div className="flex flex-wrap gap-1.5">
            {GLYPHS.map((glyph) => (
              <Button
                key={glyph}
                size="sm"
                variant={node.glyph === glyph ? "default" : "secondary"}
                aria-pressed={node.glyph === glyph}
                aria-label={GLYPH_LABELS[glyph]}
                title={GLYPH_LABELS[glyph]}
                className="min-w-10 font-semibold"
                onClick={() =>
                  annotate({ glyph: node.glyph === glyph ? null : glyph })
                }
              >
                {glyph}
              </Button>
            ))}
          </div>
        </div>
      )}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className="text-[13px] text-muted-foreground">
            Mũi tên và ô đánh dấu ({marks})
          </p>
          <Button
            size="sm"
            variant="ghost"
            onClick={clearMarks}
            disabled={marks === 0}
          >
            <Eraser aria-hidden /> Xóa hết
          </Button>
        </div>
        {touch ? <TouchPen /> : <MouseGuide />}
      </div>
    </div>
  );
}
