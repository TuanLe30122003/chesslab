"use client";

import { memo, useEffect, useMemo, useRef, type ReactNode } from "react";
import { mainline, type MoveTree, type TreeNode } from "@/lib/analysis/tree";
import { moveNumberLabel } from "@/lib/chess/position";
import { formatScore, VERDICTS } from "@/lib/engine/score";
import { useEngineStore } from "@/lib/engine/store";
import { revealInPanel } from "@/lib/reveal";
import { cn } from "@/lib/utils";
import { useWorkbench } from "./context";
import { VERDICT_STYLES } from "./move-feedback";
import { useReview } from "./use-review";

const MoveButton = memo(function MoveButton({
  id,
  prefix,
  wide,
}: {
  id: string;
  prefix?: string;
  wide?: boolean;
}) {
  const node = useWorkbench((state) => state.tree.nodes[id]);
  const active = useWorkbench((state) => state.current === id);
  const goTo = useWorkbench((state) => state.goTo);
  const enabled = useEngineStore((state) => state.enabled);
  const review = useReview(id);
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (active && ref.current) revealInPanel(ref.current);
  }, [active]);

  if (!node?.move) return null;
  const verdict = enabled ? review?.judgement.verdict : undefined;
  const mark = node.glyph ?? (verdict ? VERDICTS[verdict].mark : "");
  const flagged =
    verdict === "inaccuracy" || verdict === "mistake" || verdict === "blunder";

  return (
    <button
      ref={ref}
      type="button"
      onClick={() => goTo(id)}
      aria-current={active ? "step" : undefined}
      className={cn(
        "rounded-[4px] px-1.5 py-0.5 text-left outline-none hover:bg-accent active:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
        wide
          ? "flex w-full items-baseline justify-between gap-2 px-2 py-1 pointer-coarse:relative pointer-coarse:min-h-10 pointer-coarse:items-center pointer-coarse:after:absolute pointer-coarse:after:inset-x-0 pointer-coarse:after:-inset-y-0.5"
          : "pointer-coarse:py-2",
        active && "bg-primary text-primary-foreground hover:bg-primary",
      )}
    >
      <span className={cn(wide && "font-medium")}>
        {prefix && (
          <span
            className={cn("mr-0.5", !active && "text-muted-foreground")}
          >
            {prefix}
          </span>
        )}
        {node.move.san}
        {mark && (
          <span
            className={cn(
              "ml-0.5 font-semibold",
              flagged && !active && !node.glyph && verdict
                ? VERDICT_STYLES[verdict].className
                : undefined,
            )}
          >
            {mark}
          </span>
        )}
      </span>
      {wide && enabled && review && (
        <span
          className={cn(
            "tabular font-mono text-[11px]",
            active ? "text-primary-foreground/80" : "text-muted-foreground",
          )}
        >
          {formatScore(review.after.lines[0].score)}
        </span>
      )}
    </button>
  );
});

const Comment = ({ children }: { children: ReactNode }) => (
  <span className="px-1.5 text-muted-foreground italic">{children}</span>
);

function VariationTokens({
  tree,
  startId,
}: {
  tree: MoveTree;
  startId: string;
}): ReactNode {
  const tokens: ReactNode[] = [];
  let node: TreeNode | undefined = tree.nodes[startId];
  let force = true;

  while (node) {
    const parent: TreeNode = tree.nodes[node.parent as string];
    tokens.push(
      <MoveButton
        key={node.id}
        id={node.id}
        prefix={moveNumberLabel(parent.fen, force) || undefined}
      />,
    );
    force = false;
    if (node.comment) {
      tokens.push(<Comment key={`${node.id}-c`}>{node.comment}</Comment>);
      force = true;
    }
    if (node.id !== startId && parent.children[0] === node.id) {
      for (const other of parent.children.slice(1)) {
        tokens.push(
          <span key={`${other}-v`} className="text-muted-foreground">
            (<VariationTokens tree={tree} startId={other} />)
          </span>,
        );
        force = true;
      }
    }
    node = node.children[0] ? tree.nodes[node.children[0]] : undefined;
  }
  return tokens;
}

type Item =
  | { type: "row"; key: string; number: string; white?: string; black?: string }
  | { type: "block"; key: string; comment: string; variations: string[] };

function layout(tree: MoveTree): Item[] {
  const items: Item[] = [];
  let open: Extract<Item, { type: "row" }> | null = null;

  for (const node of mainline(tree)) {
    if (!node.move || node.parent === null) {
      if (node.comment) {
        items.push({
          type: "block",
          key: "intro",
          comment: node.comment,
          variations: [],
        });
      }
      continue;
    }
    const parent = tree.nodes[node.parent];
    const number = moveNumberLabel(parent.fen, true).replace(/\.+$/, "");
    if (node.move.color === "white") {
      open = { type: "row", key: node.id, number, white: node.id };
      items.push(open);
    } else if (open) {
      open.black = node.id;
      open = null;
    } else {
      items.push({ type: "row", key: node.id, number, black: node.id });
    }
    const variations = parent.children.slice(1);
    if (node.comment || variations.length > 0) {
      items.push({
        type: "block",
        key: `${node.id}-b`,
        comment: node.comment,
        variations,
      });
      open = null;
    }
  }
  return items;
}

export function MoveTree() {
  const tree = useWorkbench((state) => state.tree);
  const items = useMemo(() => layout(tree), [tree]);

  if (tree.nodes[tree.root].children.length === 0 && items.length === 0) {
    return (
      <p className="p-4 text-sm text-muted-foreground">
        Chưa có nước đi nào. Kéo quân trên bàn cờ, hoặc nhập PGN/FEN để bắt đầu.
      </p>
    );
  }

  return (
    <div className="text-sm" data-testid="move-tree">
      {items.map((item) =>
        item.type === "row" ? (
          <div
            key={item.key}
            className="grid grid-cols-[2.75rem_1fr_1fr] items-stretch border-b border-border/50"
          >
            <span className="tabular flex items-center justify-center bg-muted/40 text-xs text-muted-foreground">
              {item.number}
            </span>
            <span className="p-0.5">
              {item.white ? (
                <MoveButton id={item.white} wide />
              ) : (
                <span className="px-2 py-1 text-muted-foreground">…</span>
              )}
            </span>
            <span className="p-0.5">
              {item.black && <MoveButton id={item.black} wide />}
            </span>
          </div>
        ) : (
          <div
            key={item.key}
            className="space-y-1 border-b border-border/50 bg-muted/25 py-1.5 pr-2 pl-3 text-[13px] leading-6 pointer-coarse:leading-9"
          >
            {item.comment && (
              <p className="text-foreground/85">{item.comment}</p>
            )}
            {item.variations.map((id) => (
              <div key={id} className="border-l-2 border-border pl-1.5">
                <VariationTokens tree={tree} startId={id} />
              </div>
            ))}
          </div>
        ),
      )}
    </div>
  );
}
