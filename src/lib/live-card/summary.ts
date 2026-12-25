import type { TreeNode } from "../analysis/tree";
import { formatLine, moveNumberLabel } from "../chess/position";
import { formatScore, type Score } from "../engine/score";

const RECENT_PLIES = 6;

export interface PlayedSoFar {
  move: string;
  score: string;
  moves: string;
}

export interface GameSummary {
  title: string;
  artist: string;
  album: string;
}

export function describePath({
  path,
  score,
  mark,
}: {
  path: TreeNode[];
  score: Score | null;
  mark: string;
}): PlayedSoFar {
  const evaluation = score ? formatScore(score) : "";
  const last = path[path.length - 1];
  if (!last.move) {
    return { move: "Thế ban đầu", score: evaluation, moves: "" };
  }
  const start = Math.max(0, path.length - 1 - RECENT_PLIES);
  const recent = path
    .slice(start + 1)
    .flatMap((node) => (node.move ? [node.move.san] : []));
  const line = formatLine(recent, path[start].fen);
  return {
    move: `${moveNumberLabel(path[path.length - 2].fen, true)} ${last.move.san}${mark}`,
    score: evaluation,
    moves: `${start > 0 ? "… " : ""}${line}`,
  };
}

export function summarizeGame({
  opening,
  ...rest
}: {
  path: TreeNode[];
  score: Score | null;
  mark: string;
  opening: string | null;
}): GameSummary {
  const { move, score, moves } = describePath(rest);
  const single = rest.path.length === 2;
  return {
    title: [move, score].filter(Boolean).join("  "),
    artist: (single ? (opening ?? moves) : moves) || "Chưa có nước nào",
    album: opening ?? "ChessLab",
  };
}
