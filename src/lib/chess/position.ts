import { Chess, type Move, type Square } from "chess.js";

export const START_FEN =
  "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

export type Side = "white" | "black";
export type PromotionPiece = "q" | "r" | "b" | "n";

export interface PlayedMove {
  san: string;
  uci: string;
  from: Square;
  to: Square;
  color: Side;
  fen: string;
}

export interface PositionStatus {
  turn: Side;
  check: boolean;
  checkmate: boolean;
  draw: boolean;
  dests: Map<Square, Square[]>;
}

export const positionKey = (fen: string) =>
  fen.split(" ").slice(0, 4).join(" ");

export const turnOf = (fen: string): Side =>
  fen.split(" ")[1] === "b" ? "black" : "white";

export const toPlayedMove = (move: Move): PlayedMove => ({
  san: move.san,
  uci: `${move.from}${move.to}${move.promotion ?? ""}`,
  from: move.from,
  to: move.to,
  color: move.color === "w" ? "white" : "black",
  fen: move.after,
});

const STATUS_CACHE_LIMIT = 400;
const statusCache = new Map<string, PositionStatus>();

export function positionStatus(fen: string): PositionStatus {
  const cached = statusCache.get(fen);
  if (cached) return cached;

  const chess = new Chess(fen);
  const dests = new Map<Square, Square[]>();
  for (const move of chess.moves({ verbose: true })) {
    const targets = dests.get(move.from);
    if (!targets) dests.set(move.from, [move.to]);
    else if (!targets.includes(move.to)) targets.push(move.to);
  }

  const status: PositionStatus = {
    turn: turnOf(fen),
    check: chess.inCheck(),
    checkmate: chess.isCheckmate(),
    draw:
      chess.isStalemate() ||
      chess.isInsufficientMaterial() ||
      chess.isDrawByFiftyMoves(),
    dests,
  };

  if (statusCache.size >= STATUS_CACHE_LIMIT) {
    const oldest = statusCache.keys().next().value;
    if (oldest !== undefined) statusCache.delete(oldest);
  }
  statusCache.set(fen, status);
  return status;
}

export function playMove(
  fen: string,
  from: string,
  to: string,
  promotion?: PromotionPiece,
): PlayedMove | null {
  try {
    return toPlayedMove(new Chess(fen).move({ from, to, promotion }));
  } catch {
    return null;
  }
}

export const playUci = (fen: string, uci: string) =>
  playMove(
    fen,
    uci.slice(0, 2),
    uci.slice(2, 4),
    (uci[4] as PromotionPiece | undefined) ?? undefined,
  );

export function isPromotion(fen: string, from: string, to: string) {
  const rank = to[1];
  if (rank !== "8" && rank !== "1") return false;
  return new Chess(fen).get(from as Square)?.type === "p";
}

export function uciLineToSan(fen: string, ucis: string[], limit = 10) {
  const chess = new Chess(fen);
  const sans: string[] = [];
  for (const uci of ucis.slice(0, limit)) {
    try {
      sans.push(
        chess.move({
          from: uci.slice(0, 2),
          to: uci.slice(2, 4),
          promotion: uci[4],
        }).san,
      );
    } catch {
      break;
    }
  }
  return sans;
}

export function validateFen(fen: string): string | null {
  try {
    return new Chess(fen.trim()).fen();
  } catch {
    return null;
  }
}

export const plyOf = (fen: string) => {
  const [, turn, , , , fullmove] = fen.split(" ");
  return (Number(fullmove ?? 1) - 1) * 2 + (turn === "b" ? 1 : 0);
};

export const moveNumberLabel = (fenBefore: string, forced = false) => {
  const [, turn, , , , fullmove] = fenBefore.split(" ");
  if (turn === "w") return `${fullmove}.`;
  return forced ? `${fullmove}...` : "";
};

export function formatLine(sans: string[], startFen = START_FEN) {
  let ply = plyOf(startFen);
  return sans
    .map((san, index) => {
      const number = Math.floor(ply / 2) + 1;
      const prefix =
        ply % 2 === 0 ? `${number}.` : index === 0 ? `${number}...` : "";
      ply += 1;
      return prefix ? `${prefix} ${san}` : san;
    })
    .join(" ");
}
