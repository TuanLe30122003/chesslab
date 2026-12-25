"use client";

import { GitBranch, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useWorkbench } from "@/components/workbench/context";
import { pathTo } from "@/lib/analysis/tree";
import { formatLine } from "@/lib/chess/position";
import { cn } from "@/lib/utils";

export function SavedBranches() {
  const tree = useWorkbench((state) => state.tree);
  const current = useWorkbench((state) => state.current);
  const variations = useWorkbench((state) => state.variations);
  const goTo = useWorkbench((state) => state.goTo);
  const nameVariation = useWorkbench((state) => state.nameVariation);
  const forgetVariation = useWorkbench((state) => state.forgetVariation);
  const [name, setName] = useState("");

  const lineOf = (id: string) =>
    formatLine(
      pathTo(tree, id).flatMap((node) => (node.move ? [node.move.san] : [])),
      tree.nodes[tree.root].fen,
    );

  return (
    <div className="space-y-4 p-3" data-testid="saved-branches">
      <form
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (!name.trim()) return;
          nameVariation(name.trim());
          setName("");
        }}
      >
        <label htmlFor="branch-name" className="text-sm font-semibold">
          Lưu nhánh đang xem
        </label>
        <p className="text-[13px] text-muted-foreground">
          {current === tree.root ? "Thế cờ ban đầu" : lineOf(current)}
        </p>
        <div className="flex gap-2">
          <Input
            id="branch-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={120}
            placeholder="Tên nhánh"
          />
          <Button type="submit" disabled={!name.trim()}>
            Lưu
          </Button>
        </div>
      </form>
      {variations.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Chưa có nhánh nào được đặt tên. Đi tới cuối một biến thể rồi lưu lại để
          quay về nhanh.
        </p>
      ) : (
        <ul className="space-y-1">
          {variations.map((variation) => (
            <li
              key={variation.nodeId}
              className={cn(
                "flex items-start gap-1 rounded-md hover:bg-accent",
                variation.nodeId === current && "bg-accent",
              )}
            >
              <button
                type="button"
                onClick={() => goTo(variation.nodeId)}
                className="flex min-w-0 flex-1 gap-2 rounded-md p-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <GitBranch
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  aria-hidden
                />
                <span className="min-w-0">
                  <span className="block text-sm font-medium">
                    {variation.name}
                  </span>
                  <span className="line-clamp-2 text-xs text-muted-foreground">
                    {lineOf(variation.nodeId)}
                  </span>
                </span>
              </button>
              <Button
                variant="ghost"
                size="icon-sm"
                className="mt-1 mr-1"
                aria-label={`Bỏ tên nhánh ${variation.name}`}
                onClick={() => forgetVariation(variation.nodeId)}
              >
                <X />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
