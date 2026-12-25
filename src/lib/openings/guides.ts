import { BLACK_D4_GUIDES } from "@/data/guides/black-d4";
import { BLACK_E4_GUIDES } from "@/data/guides/black-e4";
import { GROUPS } from "@/data/guides/groups";
import { WHITE_GUIDES } from "@/data/guides/white";
import { lineFromSans } from "../chess/notation";
import { positionKey } from "../chess/position";
import type {
  GroupGuide,
  GroupId,
  Opening,
  OpeningGuide,
  StrategyContent,
} from "./types";

export const GUIDES: OpeningGuide[] = [
  ...WHITE_GUIDES,
  ...BLACK_E4_GUIDES,
  ...BLACK_D4_GUIDES,
].sort((a, b) => b.popularity - a.popularity);

export const guideById = new Map(GUIDES.map((guide) => [guide.id, guide]));

const guideByFamily = new Map(
  GUIDES.flatMap((guide) =>
    guide.families.map((family): [string, OpeningGuide] => [family, guide]),
  ),
);

let anchors: Map<string, OpeningGuide> | null = null;

const anchorIndex = () => {
  if (!anchors) {
    anchors = new Map();
    for (const guide of GUIDES) {
      for (const sans of guide.anchors) {
        const line = lineFromSans(sans);
        anchors.set(positionKey(line[line.length - 1].fen), guide);
      }
    }
  }
  return anchors;
};

export function groupFor(sans: string[]): GroupGuide {
  const [first, reply] = sans;
  let id: GroupId = "flank";
  if (first === "e4") id = reply === "e5" || !reply ? "open" : "semi-open";
  else if (first === "d4") {
    id =
      reply === "d5" || !reply
        ? "closed"
        : reply === "Nf6"
          ? "indian"
          : "semi-closed";
  }
  return GROUPS[id];
}

export interface ResolvedStrategy {
  guide: OpeningGuide | null;
  content: StrategyContent;
  title: string;
  exact: boolean;
}

export function resolveStrategy(
  fens: string[],
  sans: string[],
  opening: Opening | null,
): ResolvedStrategy {
  const index = anchorIndex();
  let anchored: OpeningGuide | undefined;
  for (let ply = fens.length - 1; ply >= 0 && !anchored; ply -= 1) {
    anchored = index.get(positionKey(fens[ply]));
  }
  const byFamily = opening ? guideByFamily.get(opening.family) : undefined;
  const guide = anchored ?? byFamily ?? null;
  if (guide) {
    return {
      guide,
      content: guide,
      title: guide.viName,
      exact: !opening || opening.family === guide.name || guide === anchored,
    };
  }
  const group = groupFor(sans);
  return { guide: null, content: group, title: group.viName, exact: false };
}

export function strategyForLine(sans: string, opening: Opening | null) {
  const line = lineFromSans(sans);
  return resolveStrategy(
    line.map((move) => move.fen),
    line.map((move) => move.san),
    opening,
  );
}

export const guideForFamily = (family: string) =>
  guideByFamily.get(family) ?? null;
