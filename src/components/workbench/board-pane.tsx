"use client";

import {
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  FlipVertical2,
  Pause,
  Play,
  Redo2,
  RotateCcw,
  Undo2,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { Board } from "@/components/board/board";
import { ENGINE_ARROW, LEVEL_ARROW } from "@/components/board/colors";
import { EvalBar } from "@/components/board/eval-bar";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { usePen } from "@/lib/analysis/pen";
import type { WorkbenchState } from "@/lib/analysis/workbench-store";
import { positionKey } from "@/lib/chess/position";
import { useEngineStore } from "@/lib/engine/store";
import { pickKey } from "@/lib/engine/strength";
import { cn } from "@/lib/utils";
import { haptic } from "@/lib/native-app";
import { useWorkbench, useWorkbenchStore } from "./context";
import { useCurrentScore } from "./use-review";

export function ToolButton({
  label,
  children,
  ...props
}: { label: string; children: ReactNode } & ComponentProps<typeof Button>) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={label} {...props}>
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

function BoardEvalBar({ slim }: { slim: boolean }) {
  const score = useCurrentScore();
  const enabled = useEngineStore((state) => state.enabled);
  const orientation = useWorkbench((state) => state.orientation);
  if (!enabled) return null;
  return <EvalBar score={score} orientation={orientation} slim={slim} />;
}

function ConnectedBoard({ engine }: { engine: boolean }) {
  const node = useWorkbench((state) => state.tree.nodes[state.current]);
  const orientation = useWorkbench((state) => state.orientation);
  const store = useWorkbenchStore();
  const toggleArrow = useWorkbench((state) => state.toggleArrow);
  const toggleSquare = useWorkbench((state) => state.toggleSquare);
  const key = positionKey(node.fen);
  const pen = usePen((state) => state.pen);
  const limited = useEngineStore((state) => state.elo !== null);
  const hint = useEngineStore((state) => {
    if (!engine || !state.enabled) return null;
    const move =
      state.elo === null
        ? state.evaluations[key]?.best
        : state.picks[pickKey(key, state.elo)]?.uci;
    return move ?? null;
  });

  const play = useCallback<WorkbenchState["play"]>(
    (from, to, promotion) => {
      if (!store.getState().play(from, to, promotion)) return false;
      const { tree, current } = store.getState();
      haptic(tree.nodes[current].move?.san.includes("x") ? "medium" : "light");
      return true;
    },
    [store],
  );

  return (
    <Board
      fen={node.fen}
      orientation={orientation}
      lastMove={node.move}
      hint={hint}
      hintColor={limited ? LEVEL_ARROW : ENGINE_ARROW}
      arrows={node.arrows}
      squares={node.squares}
      pen={pen}
      onMove={play}
      onToggleArrow={toggleArrow}
      onToggleSquare={toggleSquare}
    />
  );
}

const AUTOPLAY_INTERVAL = 900;

function AutoplayButton() {
  const step = useWorkbench((state) => state.step);
  const current = useWorkbench((state) => state.current);
  const atEnd = useWorkbench((state) => state.current === state.leaf);
  const [playing, setPlaying] = useState(false);
  const active = playing && !atEnd;

  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => step(1), AUTOPLAY_INTERVAL);
    return () => clearTimeout(timer);
  }, [active, current, step]);

  return (
    <ToolButton
      label={active ? "Dừng" : "Tự chạy các nước"}
      onClick={() => setPlaying(!active)}
      disabled={atEnd}
    >
      {active ? <Pause /> : <Play />}
    </ToolButton>
  );
}

export function BoardArea({
  engine,
  slim = false,
}: {
  engine: boolean;
  slim?: boolean;
}) {
  return (
    <div className={cn("flex", slim ? "gap-1.5" : "gap-2")}>
      {engine && <BoardEvalBar slim={slim} />}
      <div className="min-w-0 flex-1">
        <ConnectedBoard engine={engine} />
      </div>
    </div>
  );
}

export function Controls({ roomy = false }: { roomy?: boolean }) {
  const step = useWorkbench((state) => state.step);
  const first = useWorkbench((state) => state.first);
  const last = useWorkbench((state) => state.last);
  const flip = useWorkbench((state) => state.flip);
  const undo = useWorkbench((state) => state.undo);
  const redo = useWorkbench((state) => state.redo);
  const reset = useWorkbench((state) => state.reset);
  const atStart = useWorkbench((state) => state.current === state.tree.root);
  const atEnd = useWorkbench((state) => state.current === state.leaf);
  const canUndo = useWorkbench((state) => state.past.length > 0);
  const canRedo = useWorkbench((state) => state.future.length > 0);

  return (
    <div
      className={cn(
        "flex items-center justify-between",
        roomy
          ? "[&_button]:h-11 [&_button]:w-auto [&_button]:min-w-0 [&_button]:flex-1 [&>div]:contents"
          : "gap-2 pointer-coarse:gap-0 pointer-coarse:[&_button]:w-auto pointer-coarse:[&_button]:min-w-0 pointer-coarse:[&_button]:flex-1 pointer-coarse:[&>div]:contents",
      )}
    >
      <div className="flex">
        <ToolButton label="Lật bàn cờ (F)" onClick={flip}>
          <FlipVertical2 />
        </ToolButton>
        <ToolButton label="Đặt lại bàn cờ" onClick={reset}>
          <RotateCcw />
        </ToolButton>
      </div>
      <div className="flex">
        <ToolButton label="Về đầu (Home)" onClick={first} disabled={atStart}>
          <ChevronFirst />
        </ToolButton>
        <ToolButton
          label="Lùi một nước (←)"
          onClick={() => step(-1)}
          disabled={atStart}
        >
          <ChevronLeft />
        </ToolButton>
        <ToolButton
          label="Tiến một nước (→)"
          onClick={() => step(1)}
          disabled={atEnd}
        >
          <ChevronRight />
        </ToolButton>
        <AutoplayButton />
        <ToolButton label="Đến cuối (End)" onClick={last} disabled={atEnd}>
          <ChevronLast />
        </ToolButton>
      </div>
      <div className="flex">
        <ToolButton label="Hoàn tác (⌘Z)" onClick={undo} disabled={!canUndo}>
          <Undo2 />
        </ToolButton>
        <ToolButton label="Làm lại (⇧⌘Z)" onClick={redo} disabled={!canRedo}>
          <Redo2 />
        </ToolButton>
      </div>
    </div>
  );
}

export function BoardPane({
  engine = true,
  fit = true,
  footer,
}: {
  engine?: boolean;
  fit?: boolean;
  footer?: ReactNode;
}) {
  const board = (
    <div className="flex w-full flex-col gap-2">
      <BoardArea engine={engine} />
      <Controls />
      {footer}
    </div>
  );

  if (!fit) return board;
  return (
    <div className="flex min-h-0 flex-1 justify-center lg:[container-type:size]">
      <div
        className={cn(
          "w-full",
          engine
            ? "lg:w-[min(100cqw,calc(100cqh-1rem))]"
            : "lg:w-[min(100cqw,calc(100cqh-2.75rem))]",
          footer && "lg:w-[min(100cqw,calc(100cqh-6.75rem))]",
        )}
      >
        {board}
      </div>
    </div>
  );
}
