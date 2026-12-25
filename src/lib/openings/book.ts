import { positionKey, START_FEN, type Side } from "../chess/position";
import { asset } from "../site";
import type { Continuation, Opening, RawBook } from "./types";

const BLACK_CHOICE = /Defen[sc]e|Countergambit|Accepted|Declined/;

export const foldText = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[’']/g, "")
    .toLowerCase();

const splitName = (name: string) => {
  const colon = name.indexOf(":");
  return colon === -1
    ? { family: name, variation: "" }
    : { family: name.slice(0, colon), variation: name.slice(colon + 1).trim() };
};

export const nameWithin = (opening: Opening | undefined, parent?: Opening) => {
  if (!opening) return "";
  if (!parent || !opening.name.startsWith(parent.name)) {
    return parent?.family === opening.family && opening.variation
      ? opening.variation
      : opening.name;
  }
  return opening.name.slice(parent.name.length).replace(/^[:,\s]+/, "");
};

export class OpeningBook {
  readonly openings: Opening[];
  private readonly indexByKey = new Map<string, number>();
  private readonly passing = new Map<number, Opening[]>();
  private readonly named = new Map<number, Opening>();
  private readonly searchText: string[];

  constructor(raw: RawBook) {
    raw.positions.forEach((key, index) => this.indexByKey.set(key, index));

    const shortest = new Map<string, number>();
    for (const [, name, , path] of raw.openings) {
      const { family } = splitName(name);
      const known = shortest.get(family);
      if (known === undefined || path.length < known) {
        shortest.set(family, path.length);
      }
    }

    this.openings = raw.openings.map(([eco, name, sans, path], id) => {
      const { family, variation } = splitName(name);
      const parity: Side =
        (shortest.get(family) ?? path.length) % 2 === 1 ? "white" : "black";
      const side: Side = BLACK_CHOICE.test(family) ? "black" : parity;
      return { id, eco, name, family, variation, sans, path, side };
    });

    this.searchText = this.openings.map((opening) => foldText(opening.name));

    for (const opening of this.openings) {
      for (const position of new Set(opening.path)) {
        const list = this.passing.get(position);
        if (list) list.push(opening);
        else this.passing.set(position, [opening]);
      }
      const last = opening.path[opening.path.length - 1];
      const known = this.named.get(last);
      if (!known || opening.path.length < known.path.length) {
        this.named.set(last, opening);
      }
    }
  }

  private indexOf(fen: string) {
    return this.indexByKey.get(positionKey(fen));
  }

  isStart(fen: string) {
    return positionKey(fen) === positionKey(START_FEN);
  }

  openingAt(fen: string): Opening | undefined {
    const index = this.indexOf(fen);
    return index === undefined ? undefined : this.named.get(index);
  }

  deepestOpening(fens: string[]): { opening: Opening; ply: number } | null {
    for (let ply = fens.length - 1; ply >= 0; ply -= 1) {
      const opening = this.openingAt(fens[ply]);
      if (opening) return { opening, ply };
    }
    return null;
  }

  isBookPosition(fen: string) {
    return this.isStart(fen) || this.passing.has(this.indexOf(fen) ?? -1);
  }

  passingThrough(fen: string): Opening[] {
    if (this.isStart(fen)) return this.openings;
    const index = this.indexOf(fen);
    return index === undefined ? [] : (this.passing.get(index) ?? []);
  }

  linesTo(placement: string): string[] {
    const lines = new Set<string>();
    for (const [key, index] of this.indexByKey) {
      if (!key.startsWith(`${placement} `)) continue;
      for (const { path, sans } of this.passing.get(index) ?? []) {
        lines.add(
          sans
            .split(" ")
            .slice(0, path.indexOf(index) + 1)
            .join(" "),
        );
      }
    }
    return [...lines];
  }

  continuations(fen: string): Continuation[] {
    const fromStart = this.isStart(fen);
    const index = this.indexOf(fen);
    if (index === undefined) return [];
    const byNext = new Map<number, { san: string; count: number }>();
    for (const opening of this.passingThrough(fen)) {
      const ply = fromStart ? 0 : opening.path.indexOf(index) + 1;
      const next = opening.path[ply];
      if (next === undefined) continue;
      const entry = byNext.get(next);
      if (entry) entry.count += 1;
      else byNext.set(next, { san: opening.sans.split(" ")[ply], count: 1 });
    }
    return [...byNext.entries()]
      .map(([next, { san, count }]) => ({
        san,
        count,
        opening: this.named.get(next),
      }))
      .sort((a, b) => b.count - a.count || a.san.localeCompare(b.san));
  }

  searchByEco(prefix: string): Opening[] {
    const wanted = prefix.toUpperCase();
    return this.openings.filter((opening) => opening.eco.startsWith(wanted));
  }

  searchByName(query: string, alias?: (opening: Opening) => string): Opening[] {
    const words = foldText(query).split(/[\s:,]+/).filter(Boolean);
    if (words.length === 0) return [];
    return this.openings.filter((opening, index) => {
      const text = alias
        ? `${this.searchText[index]} ${alias(opening)}`
        : this.searchText[index];
      return words.every((word) => text.includes(word));
    });
  }
}

let pending: Promise<OpeningBook> | null = null;

export function loadBook(): Promise<OpeningBook> {
  pending ??= fetch(asset("/data/openings.json"))
    .then((response) => {
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return response.json() as Promise<RawBook>;
    })
    .then((raw) => new OpeningBook(raw))
    .catch((error: unknown) => {
      pending = null;
      throw error;
    });
  return pending;
}
