"use client";

import { Chess } from "chess.js";
import { ChevronRight } from "lucide-react";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { useWorkbench } from "@/components/workbench/context";
import { pathTo } from "@/lib/analysis/tree";
import { moveNumberLabel, START_FEN } from "@/lib/chess/position";
import { nameWithin, type OpeningBook } from "@/lib/openings/book";
import { showLine } from "@/lib/openings/explorer";
import type { Opening } from "@/lib/openings/types";
import { revealInPanel } from "@/lib/reveal";
import { cn } from "@/lib/utils";

const PAGE = 8;

interface BranchProps {
  book: OpeningBook;
  fen: string;
  path: string;
  depth: number;
  parent?: Opening;
  active: string;
  toggles: Record<string, boolean>;
  onToggle: (path: string, open: boolean) => void;
}

const isPrefix = (path: string, line: string) =>
  line === path || line.startsWith(`${path} `);

const Branch = memo(function Branch({
  book,
  fen,
  path,
  depth,
  parent,
  active,
  toggles,
  onToggle,
}: BranchProps) {
  const [limit, setLimit] = useState(PAGE);
  const children = useMemo(
    () =>
      book.continuations(fen).map((item) => {
        const chess = new Chess(fen);
        chess.move(item.san);
        return { ...item, fen: chess.fen() };
      }),
    [book, fen],
  );
  const number = moveNumberLabel(fen, true);
  const shown = children.filter(
    (child, index) =>
      index < limit || isPrefix(`${path} ${child.san}`.trim(), active),
  );
  const rest = children.length - shown.length;

  return (
    <ul>
      {shown.map((child) => {
        const childPath = `${path} ${child.san}`.trim();
        const onLine = isPrefix(childPath, active);
        const expandable = book.continuations(child.fen).length > 0;
        const open = expandable && (toggles[childPath] ?? onLine);
        const selected = childPath === active;
        return (
          <li key={child.san}>
            <div
              className={cn(
                "flex items-center rounded-md text-[13px] hover:bg-accent active:bg-accent",
                selected && "bg-accent",
              )}
              style={{ paddingLeft: `${depth * 0.625}rem` }}
            >
              <button
                type="button"
                aria-label={
                  open ? `Thu gọn ${child.san}` : `Mở rộng ${child.san}`
                }
                aria-expanded={expandable ? open : undefined}
                disabled={!expandable}
                onClick={() => onToggle(childPath, !open)}
                className="grid size-7 shrink-0 pointer-coarse:size-11 place-items-center rounded text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-0"
              >
                <ChevronRight
                  className={cn(
                    "size-3.5 transition-transform",
                    open && "rotate-90",
                  )}
                  aria-hidden
                />
              </button>
              <button
                type="button"
                onClick={() => showLine(childPath)}
                aria-current={selected ? "true" : undefined}
                className="flex min-w-0 flex-1 items-baseline gap-2 rounded py-1 pr-2 text-left outline-none pointer-coarse:min-h-11 pointer-coarse:items-center focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span
                  className={cn(
                    "shrink-0 font-semibold",
                    onLine && "text-primary",
                  )}
                >
                  <span className="mr-0.5 text-xs font-normal text-muted-foreground">
                    {number}
                  </span>
                  {child.san}
                </span>
                <span className="truncate text-muted-foreground">
                  {nameWithin(child.opening, parent)}
                </span>
                <span className="tabular ml-auto pl-1 text-xs text-muted-foreground">
                  {child.count}
                </span>
              </button>
            </div>
            {open && (
              <Branch
                book={book}
                fen={child.fen}
                path={childPath}
                depth={depth + 1}
                parent={child.opening ?? parent}
                active={active}
                toggles={toggles}
                onToggle={onToggle}
              />
            )}
          </li>
        );
      })}
      {rest > 0 && (
        <li style={{ paddingLeft: `${depth * 0.625 + 1.75}rem` }}>
          <button
            type="button"
            onClick={() => setLimit(children.length)}
            className="rounded py-1 text-xs text-primary pointer-coarse:min-h-11 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
          >
            Thêm {rest} nước khác
          </button>
        </li>
      )}
    </ul>
  );
});

export function OpeningTree({ book }: { book: OpeningBook }) {
  const [toggles, setToggles] = useState<Record<string, boolean>>({});
  const active = useWorkbench(
    useShallow((state) =>
      pathTo(state.tree, state.current)
        .flatMap((node) => (node.move ? [node.move.san] : []))
        .join(" "),
    ),
  );
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const row = root.current?.querySelector<HTMLElement>("[aria-current=true]");
    if (row) revealInPanel(row);
  }, [active]);

  const toggle = useCallback(
    (path: string, open: boolean) =>
      setToggles((previous) => ({ ...previous, [path]: open })),
    [],
  );

  return (
    <div ref={root} data-testid="opening-tree">
      <p className="flex justify-between px-2 pb-1 text-xs text-muted-foreground">
        <span>Nước đi</span>
        <span>Số biến thể</span>
      </p>
      <Branch
        book={book}
        fen={START_FEN}
        path=""
        depth={0}
        active={active}
        toggles={toggles}
        onToggle={toggle}
      />
    </div>
  );
}
