"use client";

import { createContext, useContext, useEffect, type ReactNode } from "react";
import { useStore } from "zustand";
import { useShallow } from "zustand/react/shallow";
import { pathTo } from "@/lib/analysis/tree";
import type {
  WorkbenchState,
  WorkbenchStore,
} from "@/lib/analysis/workbench-store";
import { setEngineContext, useEngineStore } from "@/lib/engine/store";

const WorkbenchContext = createContext<WorkbenchStore | null>(null);

export function useWorkbenchStore(): WorkbenchStore {
  const store = useContext(WorkbenchContext);
  if (!store) throw new Error("Thiếu WorkbenchProvider");
  return store;
}

export const useWorkbench = <T,>(selector: (state: WorkbenchState) => T): T =>
  useStore(useWorkbenchStore(), selector);

export const useLineFens = () =>
  useWorkbench(
    useShallow((state) =>
      pathTo(state.tree, state.leaf).map((node) => node.fen),
    ),
  );

export const usePathFens = () =>
  useWorkbench(
    useShallow((state) =>
      pathTo(state.tree, state.current).map((node) => node.fen),
    ),
  );

function EngineBridge() {
  const line = useLineFens();
  const current = useWorkbench((state) => state.tree.nodes[state.current].fen);

  useEffect(() => {
    void useEngineStore.persist.rehydrate();
    return () => setEngineContext(null);
  }, []);

  useEffect(() => {
    setEngineContext({ current, line });
  }, [current, line]);

  return null;
}

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  target.closest("input, textarea, select, [contenteditable], [role=slider]") !==
    null;

function KeyboardShortcuts() {
  const store = useWorkbenchStore();

  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if (isTyping(event.target) || event.defaultPrevented) return;
      if (document.querySelector('[role="dialog"], [role="menu"]')) return;
      const state = store.getState();
      const command = event.metaKey || event.ctrlKey;

      if (command && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) state.redo();
        else state.undo();
        return;
      }
      if (command || event.altKey) return;

      const actions: Record<string, () => void> = {
        ArrowLeft: () => state.step(-1),
        ArrowRight: () => state.step(1),
        ArrowUp: () => state.sibling(-1),
        ArrowDown: () => state.sibling(1),
        Home: state.first,
        End: state.last,
        f: state.flip,
        m: state.backToMainline,
      };
      const action = actions[event.key];
      if (!action) return;
      event.preventDefault();
      action();
    };
    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [store]);

  return null;
}

export function WorkbenchProvider({
  store,
  engine = true,
  children,
}: {
  store: WorkbenchStore;
  engine?: boolean;
  children: ReactNode;
}) {
  return (
    <WorkbenchContext value={store}>
      {engine && <EngineBridge />}
      <KeyboardShortcuts />
      {children}
    </WorkbenchContext>
  );
}
