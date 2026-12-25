"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { BoardArea, Controls } from "./board-pane";
import { useSheet } from "./use-sheet";

export const HANDHELD_FRAME =
  "stage-frame flex flex-col overflow-hidden short:grid short:grid-cols-[auto_minmax(0,1fr)] short:grid-rows-[auto_minmax(0,1fr)_auto]";

export const HANDHELD_HEADER =
  "relative z-20 flex h-11 shrink-0 items-center gap-1 pr-1 pl-3 short:col-start-2 short:row-start-1";

export function HandheldBody({
  engine = true,
  stowed = false,
  grip,
  children,
}: {
  engine?: boolean;
  stowed?: boolean;
  grip?: ReactNode;
  children: ReactNode;
}) {
  const { board, controls, panel, raised, startDrag, toggle } = useSheet();

  return (
    <>
      <div
        className={cn(
          "flex shrink-0 justify-center pt-1 short:col-start-1 short:row-span-2 short:row-start-1 short:px-2",
          stowed && "hidden",
        )}
      >
        <div
          ref={board}
          data-testid="stage"
          data-raised={raised}
          className="stage origin-top"
        >
          <BoardArea engine={engine} slim />
        </div>
      </div>
      <div
        ref={controls}
        className={cn(
          "relative z-10 shrink-0 bg-background px-1 short:col-start-1 short:row-start-3",
          stowed && "hidden",
        )}
      >
        <Controls roomy />
      </div>
      <div
        ref={panel}
        data-testid="sheet"
        className="relative z-10 flex min-h-0 flex-1 flex-col bg-panel after:absolute after:inset-x-0 after:top-full after:h-[60cqh] after:bg-panel short:col-start-2 short:row-span-2 short:row-start-2 short:border-l"
      >
        <div
          className="shrink-0 touch-none select-none"
          onPointerDown={startDrag}
        >
          <button
            type="button"
            disabled={stowed}
            data-sheet-handle
            aria-label="Đổi cỡ bàn cờ"
            aria-expanded={raised}
            onClick={toggle}
            className="relative flex h-3.5 w-full cursor-grab items-center justify-center outline-none after:absolute after:inset-x-0 after:-top-1 after:-bottom-2 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset active:cursor-grabbing disabled:hidden short:hidden"
          >
            <span
              aria-hidden
              className="h-1 w-9 rounded-full bg-muted-foreground/50"
            />
          </button>
          {grip}
        </div>
        {children}
      </div>
    </>
  );
}
