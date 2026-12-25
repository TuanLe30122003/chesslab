import { describe, expect, it } from "vitest";
import { parsePgn, writePgn } from "@/lib/analysis/pgn";
import { mainline, pathTo } from "@/lib/analysis/tree";

const SOURCE = `[Event "Test \\"A\\""]
[Result "1-0"]

{ Mở đầu } 1. e4 e5 (1... c5 2. Nf3 (2. c3 $1 d5) 2... d6 { [%csl Gd5,Re4][%cal Gf3d4] Sicilia }) 2. Nf3 $6 Nc6 3. Bb5 a6 1-0`;

describe("PGN", () => {
  it("keeps nested variations, comments, glyphs and marks", () => {
    const { tree, headers } = parsePgn(SOURCE);
    expect(headers.Event).toBe('Test "A"');
    expect(mainline(tree).map((node) => node.move?.san)).toEqual([
      undefined,
      "e4",
      "e5",
      "Nf3",
      "Nc6",
      "Bb5",
      "a6",
    ]);
    expect(tree.nodes[tree.root].comment).toBe("Mở đầu");

    const sicilian = Object.values(tree.nodes).find(
      (node) => node.comment === "Sicilia",
    );
    expect(sicilian?.squares).toEqual({ d5: "green", e4: "red" });
    expect(sicilian?.arrows).toEqual([{ from: "f3", to: "d4", color: "green" }]);
    const alapin = Object.values(tree.nodes).find(
      (node) => node.move?.san === "c3",
    );
    expect(alapin?.glyph).toBe("!");
    expect(
      pathTo(tree, alapin?.id ?? "").map((node) => node.move?.san),
    ).toEqual([undefined, "e4", "c5", "c3"]);
  });

  it("round-trips without losing anything", () => {
    const first = parsePgn(SOURCE);
    const text = writePgn(first.tree, first.headers);
    const second = parsePgn(text);
    expect(second.tree).toEqual(first.tree);
    expect(writePgn(second.tree, second.headers)).toBe(text);
  });

  it("round-trips a study that starts from a custom position", () => {
    const fen = "8/8/8/4k3/8/4K3/4P3/8 b - - 0 1";
    const { tree } = parsePgn(`[FEN "${fen}"]\n\n1... Kd5 2. Kd3 *`);
    const text = writePgn(tree);
    expect(text).toContain("1... Kd5 2. Kd3");
    expect(parsePgn(text).tree).toEqual(tree);
  });

  it("explains which move is illegal", () => {
    expect(() => parsePgn("1. e4 e5 2. Ke3")).toThrow("Ke3");
    expect(() => parsePgn("xin chào")).toThrow();
  });
});
