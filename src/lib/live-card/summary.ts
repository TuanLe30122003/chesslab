import type { TreeNode } from "../analysis/tree";
import { formatLine, moveNumberLabel } from "../chess/position";
import { formatScore, type Score } from "../engine/score";

const RECENT_PLIES = 6;

export interface GameSummary {
  title: string;
  artist: string;
  album: string;
}

export function summarizeGame({
  path,
  score,
  mark,
  opening,
}: {
  path: TreeNode[];
  score: Score | null;
  mark: string;
  opening: string | null;
}): GameSummary {
  const album = opening ?? "ChessLab";
  const evaluation = score ? formatScore(score) : "";
  const last = path[path.length - 1];
  if (!last.move) {
    return {
      title: ["Thế ban đầu", evaluation].filter(Boolean).join("  "),
      artist: "Chưa có nước nào",
      album,
    };
  }
  const before = path[path.length - 2].fen;
  const start = Math.max(0, path.length - 1 - RECENT_PLIES);
  const recent = path
    .slice(start + 1)
    .flatMap((node) => (node.move ? [node.move.san] : []));
  const played = `${moveNumberLabel(before, true)} ${last.move.san}${mark}`;
  const moves = formatLine(recent, path[start].fen);
  return {
    title: [played, evaluation].filter(Boolean).join("  "),
    artist:
      recent.length === 1
        ? (opening ?? moves)
        : `${start > 0 ? "… " : ""}${moves}`,
    album,
  };
}
