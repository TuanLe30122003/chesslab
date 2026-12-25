"use client";

import { ArrowUpToLine, CornerUpLeft, Trash2 } from "lucide-react";
import { isMainline } from "@/lib/analysis/tree";
import { ToolButton } from "./board-pane";
import { useWorkbench } from "./context";
import { EvalGraph } from "./eval-graph";
import { MoveFeedback } from "./move-feedback";
import { MoveTree } from "./move-tree";

function BranchActions() {
  const current = useWorkbench((state) => state.current);
  const onMainline = useWorkbench((state) =>
    isMainline(state.tree, state.current),
  );
  const atRoot = useWorkbench((state) => state.current === state.tree.root);
  const promote = useWorkbench((state) => state.promote);
  const remove = useWorkbench((state) => state.remove);
  const backToMainline = useWorkbench((state) => state.backToMainline);

  return (
    <div className="flex shrink-0 items-center gap-1 border-t px-2 py-1">
      <p className="flex-1 truncate px-1 text-xs text-muted-foreground">
        {onMainline ? "Biến thể chính" : "Đang ở nhánh phụ"}
      </p>
      <ToolButton
        label="Về biến thể chính (M)"
        onClick={backToMainline}
        disabled={onMainline}
      >
        <CornerUpLeft />
      </ToolButton>
      <ToolButton
        label="Đưa nhánh này lên chính"
        onClick={() => promote(current)}
        disabled={onMainline}
      >
        <ArrowUpToLine />
      </ToolButton>
      <ToolButton
        label="Xóa từ nước này trở đi"
        onClick={() => remove(current)}
        disabled={atRoot}
      >
        <Trash2 />
      </ToolButton>
    </div>
  );
}

export function MovePanel({ handheld = false }: { handheld?: boolean }) {
  const started = useWorkbench((state) => state.leaf !== state.tree.root);

  if (handheld) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <MoveFeedback compact />
        <div
          data-scroll-panel
          className="thin-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain"
        >
          <MoveTree />
          {started && (
            <>
              <div className="h-24">
                <EvalGraph />
              </div>
              <BranchActions />
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <MoveFeedback />
      <div
        data-scroll-panel
        className="thin-scroll min-h-24 flex-1 overflow-y-auto"
      >
        <MoveTree />
      </div>
      <BranchActions />
    </div>
  );
}
