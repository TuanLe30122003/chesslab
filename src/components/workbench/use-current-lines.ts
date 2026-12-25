import { positionKey } from "@/lib/chess/position";
import { satisfies, TERMINAL_DEPTH } from "@/lib/engine/evaluation";
import { useEngineStore } from "@/lib/engine/store";
import { useWorkbench } from "./context";

const STEADY_DEPTH = 10;

export function useCurrentLines(limit: number) {
  const fen = useWorkbench((state) => state.tree.nodes[state.current].fen);
  const key = positionKey(fen);
  const stored = useEngineStore((state) => state.evaluations[key]);
  const target = useEngineStore((state) => state.depth);
  const live = useEngineStore((state) =>
    state.live?.key === key ? state.live : null,
  );

  const active =
    live !== null &&
    (!stored ||
      live.depth >= stored.depth ||
      (Math.min(live.lines.length, limit) > stored.lines.length &&
        live.depth >= STEADY_DEPTH))
      ? live
      : null;

  return {
    fen,
    lines: (active?.lines ?? stored?.lines ?? []).slice(0, limit),
    depth: active?.depth ?? stored?.depth ?? 0,
    live: active,
    cached: active === null && stored?.source === "cache",
    terminal: stored?.depth === TERMINAL_DEPTH,
    complete: satisfies(stored, target, limit),
  };
}
