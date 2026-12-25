import { describe, expect, it } from "vitest";
import { mainline } from "@/lib/analysis/tree";
import { createWorkbenchStore } from "@/lib/analysis/workbench-store";

const play = (
  store: ReturnType<typeof createWorkbenchStore>,
  ...ucis: string[]
) => {
  for (const uci of ucis) {
    expect(store.getState().play(uci.slice(0, 2), uci.slice(2, 4))).toBe(true);
  }
};

const mainSans = (store: ReturnType<typeof createWorkbenchStore>) =>
  mainline(store.getState().tree).flatMap((node) => node.move?.san ?? []);

describe("workbench store", () => {
  it("adds a variation without touching the existing line", () => {
    const store = createWorkbenchStore();
    play(store, "e2e4", "e7e5", "g1f3");
    store.getState().step(-2);
    play(store, "c7c5");
    expect(mainSans(store)).toEqual(["e4", "e5", "Nf3"]);
    expect(Object.keys(store.getState().tree.nodes)).toHaveLength(5);
  });

  it("reuses an existing move instead of duplicating it", () => {
    const store = createWorkbenchStore();
    play(store, "e2e4", "e7e5");
    store.getState().first();
    const before = store.getState().tree;
    play(store, "e2e4");
    expect(store.getState().tree).toBe(before);
  });

  it("steps forward along the variation being studied", () => {
    const store = createWorkbenchStore();
    play(store, "e2e4", "e7e5");
    store.getState().step(-1);
    play(store, "c7c5", "g1f3");
    store.getState().first();
    store.getState().last();
    const { tree, current } = store.getState();
    expect(tree.nodes[current].move?.san).toBe("Nf3");
    store.getState().backToMainline();
    expect(store.getState().tree.nodes[store.getState().current].move?.san).toBe(
      "e4",
    );
    store.getState().last();
    expect(store.getState().tree.nodes[store.getState().current].move?.san).toBe(
      "e5",
    );
  });

  it("rejects illegal moves", () => {
    const store = createWorkbenchStore();
    expect(store.getState().play("e2", "e5")).toBe(false);
  });

  it("undoes and redoes edits, including deletions", () => {
    const store = createWorkbenchStore();
    play(store, "e2e4", "e7e5", "g1f3");
    const full = store.getState().tree;
    const second = full.nodes[full.nodes[full.root].children[0]].children[0];
    store.getState().remove(second);
    expect(mainSans(store)).toEqual(["e4"]);
    store.getState().undo();
    expect(store.getState().tree).toBe(full);
    store.getState().redo();
    expect(mainSans(store)).toEqual(["e4"]);
  });

  it("promotes a variation to the main line", () => {
    const store = createWorkbenchStore();
    play(store, "e2e4", "e7e5");
    store.getState().step(-1);
    play(store, "c7c5");
    store.getState().promote(store.getState().current);
    expect(mainSans(store)).toEqual(["e4", "c5"]);
  });

  it("drops saved variations whose moves were deleted", () => {
    const store = createWorkbenchStore();
    play(store, "e2e4", "c7c5");
    store.getState().nameVariation("Sicilia");
    expect(store.getState().variations).toHaveLength(1);
    store.getState().remove(store.getState().current);
    expect(store.getState().variations).toHaveLength(0);
  });

  it("toggles arrows and squares on the current move only", () => {
    const store = createWorkbenchStore();
    play(store, "e2e4");
    const arrow = { from: "g1", to: "f3", color: "green" } as const;
    store.getState().toggleArrow(arrow);
    store.getState().toggleSquare("d5", "red");
    const node = () =>
      store.getState().tree.nodes[store.getState().current];
    expect(node().arrows).toEqual([arrow]);
    expect(node().squares).toEqual({ d5: "red" });
    store.getState().toggleArrow({ ...arrow, color: "red" });
    expect(node().arrows).toEqual([{ ...arrow, color: "red" }]);
    store.getState().toggleArrow({ ...arrow, color: "red" });
    store.getState().toggleSquare("d5", "red");
    expect(node().arrows).toEqual([]);
    expect(node().squares).toEqual({});
  });
});
