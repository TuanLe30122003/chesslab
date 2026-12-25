"use client";

import { Fragment } from "react";
import { useShallow } from "zustand/react/shallow";
import { pathTo } from "@/lib/analysis/tree";
import { moveNumberLabel } from "@/lib/chess/position";
import { cn } from "@/lib/utils";
import { useWorkbench } from "./context";

export function LineStrip({ className }: { className?: string }) {
  const path = useWorkbench(
    useShallow((state) => pathTo(state.tree, state.leaf)),
  );
  const current = useWorkbench((state) => state.current);
  const goTo = useWorkbench((state) => state.goTo);
  const moves = path.slice(1);

  return (
    <p
      data-testid="line-strip"
      className={cn("text-sm leading-7 pointer-coarse:leading-6", className)}
    >
      {moves.length === 0 && (
        <span className="text-muted-foreground">Thế cờ ban đầu</span>
      )}
      {moves.map((node, index) => {
        const label = moveNumberLabel(path[index].fen, index === 0);
        return (
          <Fragment key={node.id}>
            {label && (
              <span className="tabular mr-0.5 text-xs text-muted-foreground">
                {label}
              </span>
            )}
            <button
              type="button"
              onClick={() => goTo(node.id)}
              aria-current={node.id === current ? "step" : undefined}
              className={cn(
                "mr-1 rounded px-1 font-medium outline-none pointer-coarse:min-w-9 pointer-coarse:px-1.5 pointer-coarse:py-1.5 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
                node.id === current &&
                  "bg-primary text-primary-foreground hover:bg-primary",
              )}
            >
              {node.move?.san}
            </button>
          </Fragment>
        );
      })}
    </p>
  );
}
