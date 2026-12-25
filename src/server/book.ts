import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { lineFromSans } from "@/lib/chess/notation";
import { formatLine, type Side } from "@/lib/chess/position";
import { OpeningBook } from "@/lib/openings/book";
import { GUIDES, guideById, strategyForLine } from "@/lib/openings/guides";
import { slugify } from "@/lib/openings/slug";
import type {
  GuideVariation,
  Opening,
  OpeningGuide,
  RawBook,
  StrategyContent,
} from "@/lib/openings/types";

let book: OpeningBook | null = null;

export const readBook = () => {
  book ??= new OpeningBook(
    JSON.parse(
      readFileSync(
        join(process.cwd(), "public", "data", "openings.json"),
        "utf8",
      ),
    ) as RawBook,
  );
  return book;
};

export interface OpeningPageData {
  slug: string;
  title: string;
  subtitle: string;
  ecoRange: string;
  side: Side;
  mainLine: string;
  mainLineText: string;
  tags: string[];
  curated: GuideVariation[];
  members: Pick<Opening, "id" | "eco" | "name" | "sans">[];
  strategy: StrategyContent;
  inherited: string | null;
}

const familiesBySlug = () =>
  new Map(
    readBook().openings.map(({ family }): [string, string] => [
      slugify(family),
      family,
    ]),
  );

export const openingSlugs = () => [
  ...new Set([...GUIDES.map(({ id }) => id), ...familiesBySlug().keys()]),
];

const familyOwners = new Map(
  GUIDES.flatMap((guide) =>
    guide.families.map((family): [string, string] => [family, guide.id]),
  ),
);

function membersOf(guide: OpeningGuide): Opening[] {
  const passing = new Set(
    guide.anchors.flatMap((anchor) =>
      readBook().passingThrough(lineFromSans(anchor).at(-1)?.fen ?? ""),
    ),
  );
  return readBook().openings.filter((opening) => {
    const owner = familyOwners.get(opening.family);
    if (owner === guide.id) return true;
    if (!passing.has(opening)) return false;
    return owner === undefined || guide.families.length === 0;
  });
}

const ecoRange = (members: Opening[], volume: string) => {
  const codes = members
    .map(({ eco }) => eco)
    .filter((eco) => eco.startsWith(volume))
    .sort();
  const first = codes[0];
  const last = codes[codes.length - 1];
  return first === last ? first : `${first} đến ${last}`;
};

const summaryOf = (members: Opening[]) =>
  members
    .map(({ id, eco, name, sans }) => ({ id, eco, name, sans }))
    .sort((a, b) => a.eco.localeCompare(b.eco) || a.sans.length - b.sans.length);

export function openingPage(slug: string): OpeningPageData | null {
  const guide = guideById.get(slug);
  if (guide) {
    const members = membersOf(guide);
    return {
      slug,
      title: guide.viName,
      subtitle: guide.name,
      ecoRange: ecoRange(members, guide.eco[0]),
      side: guide.side,
      mainLine: guide.anchors[0],
      mainLineText: formatLine(guide.anchors[0].split(" ")),
      tags: guide.tags,
      curated: guide.variations,
      members: summaryOf(members),
      strategy: guide,
      inherited: null,
    };
  }

  const family = familiesBySlug().get(slug);
  if (!family) return null;
  const members = readBook().openings.filter(
    (opening) => opening.family === family,
  );
  const root = members.reduce((shortest, opening) =>
    opening.path.length < shortest.path.length ? opening : shortest,
  );
  const strategy = strategyForLine(root.sans, root);
  return {
    slug,
    title: family,
    subtitle: strategy.title,
    ecoRange: ecoRange(members, root.eco[0]),
    side: root.side,
    mainLine: root.sans,
    mainLineText: formatLine(root.sans.split(" ")),
    tags: [],
    curated: [],
    members: summaryOf(members),
    strategy: strategy.content,
    inherited: strategy.guide
      ? `Dùng chung nội dung của ${strategy.title}, vì ${family} dẫn vào cùng dạng thế.`
      : "Khai cuộc này chưa có bài riêng, nên đây là nguyên tắc chung của cả nhóm.",
  };
}
