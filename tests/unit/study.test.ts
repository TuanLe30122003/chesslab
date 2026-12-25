import { describe, expect, it } from "vitest";
import { fromStudyPayload, toStudyPayload } from "@/lib/analysis/study";
import { parsePgn, writePgn } from "@/lib/analysis/pgn";
import { createWorkbenchStore } from "@/lib/analysis/workbench-store";
import { studySchema } from "@/server/schemas";

const PGN =
  "1. e4 e5 (1... c5 {Sicilia} 2. Nf3 (2. c3 d5) 2... d6) 2. Nf3 $1 Nc6 *";

const sample = () => {
  const store = createWorkbenchStore({ tree: parsePgn(PGN).tree });
  store.getState().last();
  store.getState().toggleArrow({ from: "f1", to: "b5", color: "green" });
  store.getState().nameVariation("Hướng chính");
  store.getState().flip();
  return store.getState();
};

describe("study payload", () => {
  it("survives a JSON round trip with every branch and note", () => {
    const state = sample();
    const payload = studySchema.parse(
      JSON.parse(JSON.stringify(toStudyPayload(state))),
    );
    const restored = fromStudyPayload(payload);
    expect(restored.tree).toEqual(state.tree);
    expect(writePgn(restored.tree)).toBe(writePgn(state.tree));
    expect(restored.current).toBe(state.current);
    expect(restored.orientation).toBe("black");
    expect(restored.variations).toEqual(state.variations);
  });

  it("drops illegal moves instead of storing a broken tree", () => {
    const payload = toStudyPayload(sample());
    const target = payload.nodes.find((node) => node.uci === "c7c5");
    if (target) target.uci = "c7c3";
    const restored = fromStudyPayload(payload);
    const moves = Object.values(restored.tree.nodes).map((node) => node.move?.san);
    expect(moves).toContain("e5");
    expect(moves).not.toContain("c5");
    expect(moves).not.toContain("d6");
  });

  it("never reuses the id of an existing move", () => {
    const payload = { ...toStudyPayload(sample()), nextId: 1 };
    const { tree } = fromStudyPayload(payload);
    expect(tree.nodes[String(tree.nextId)]).toBeUndefined();
  });
});
