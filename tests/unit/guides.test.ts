import { describe, expect, it } from "vitest";
import { STRUCTURES } from "@/data/guides/structures";
import { GROUPS } from "@/data/guides/groups";
import { lineFromSans, parseMoves } from "@/lib/chess/notation";
import { groupFor, GUIDES, strategyForLine } from "@/lib/openings/guides";
import { readBook } from "./helpers";

const book = readBook();
const fensOf = (sans: string) => lineFromSans(sans).map((move) => move.fen);

describe("strategy content", () => {
  it("has unique ids and known structures", () => {
    expect(new Set(GUIDES.map((guide) => guide.id)).size).toBe(GUIDES.length);
    for (const item of [...GUIDES, ...Object.values(GROUPS)]) {
      expect(item.structures.length).toBeGreaterThan(0);
      for (const id of item.structures) expect(STRUCTURES[id].id).toBe(id);
    }
  });

  it.each(Object.values(STRUCTURES).map((item) => [item.id, item.example]))(
    "structure %s has a legal example",
    (_, example) => {
      expect(() => lineFromSans(example)).not.toThrow();
    },
  );

  it.each(GUIDES.map((guide) => [guide.id, guide] as const))(
    "%s only uses legal lines that start from the opening",
    (_, guide) => {
      const anchors = guide.anchors.map((anchor) => fensOf(anchor).at(-1));
      for (const { moves } of guide.variations) {
        const parsed = parseMoves(`${moves} `);
        expect(parsed.error, moves).toBeNull();
        expect(parsed.moves.map((move) => move.san).join(" ")).toBe(moves);
        const reached = parsed.moves.some((move) => anchors.includes(move.fen));
        const sameFamily = guide.families.includes(
          book.deepestOpening(parsed.moves.map((move) => move.fen))?.opening
            .family ?? "",
        );
        expect(reached || sameFamily, `${guide.id}: ${moves}`).toBe(true);
      }
    },
  );

  it.each(GUIDES.map((guide) => [guide.id, guide] as const))(
    "%s matches the opening database",
    (_, guide) => {
      const found = book.deepestOpening(fensOf(guide.anchors[0]));
      expect(found, guide.id).not.toBeNull();
      expect(found?.opening.eco[0]).toBe(guide.eco[0]);
      for (const family of guide.families) {
        expect(
          book.openings.some((opening) => opening.family === family),
          family,
        ).toBe(true);
      }
    },
  );

  it("gives every opening in the database a strategy", () => {
    for (const opening of book.openings) {
      const { content } = strategyForLine(opening.sans, opening);
      expect(content.middlegame.white.length).toBeGreaterThan(0);
    }
  });

  it("prefers the most specific guide", () => {
    const line = "e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Be3";
    expect(strategyForLine(line, null).guide?.id).toBe("sicilian-najdorf");
    expect(strategyForLine("e4 c5 b3", null).guide?.id).toBe("sicilian-defense");
  });

  it("falls back to the opening group", () => {
    expect(groupFor(["e4", "e5"]).id).toBe("open");
    expect(groupFor(["d4", "Nf6"]).id).toBe("indian");
    expect(groupFor(["g3"]).id).toBe("flank");
  });
});
