import type { Side } from "../chess/position";

export type Score =
  | { type: "cp"; value: number }
  | { type: "mate"; value: number; winner?: Side };

export type Verdict =
  | "book"
  | "best"
  | "good"
  | "inaccuracy"
  | "mistake"
  | "blunder";

export const VERDICTS: Record<Verdict, { label: string; mark: string }> = {
  book: { label: "Nước theo sách", mark: "" },
  best: { label: "Nước tốt nhất", mark: "" },
  good: { label: "Nước tốt", mark: "" },
  inaccuracy: { label: "Thiếu chính xác", mark: "?!" },
  mistake: { label: "Sai lầm", mark: "?" },
  blunder: { label: "Sai lầm nghiêm trọng", mark: "??" },
};

export const VERDICT_THRESHOLDS = {
  inaccuracy: 0.1,
  mistake: 0.2,
  blunder: 0.3,
} as const;

const WIN_SCALE = 0.00368208;

export const mateWinner = (score: Score): Side | null => {
  if (score.type !== "mate") return null;
  if (score.winner) return score.winner;
  return score.value >= 0 ? "white" : "black";
};

export function winningChances(score: Score): number {
  if (score.type === "mate") return mateWinner(score) === "white" ? 1 : -1;
  const cp = Math.max(-1000, Math.min(1000, score.value));
  return 2 / (1 + Math.exp(-WIN_SCALE * cp)) - 1;
}

export const whitePercent = (score: Score) => 50 + 50 * winningChances(score);

export function formatScore(score: Score): string {
  if (score.type === "mate") {
    if (score.value === 0) return "#";
    return `${score.value > 0 ? "" : "−"}M${Math.abs(score.value)}`;
  }
  const text = Math.abs(score.value / 100).toFixed(2);
  if (text === "0.00") return text;
  return `${score.value > 0 ? "+" : "−"}${text}`;
}

export function describeScore(score: Score): string {
  if (score.type === "mate") {
    const side = mateWinner(score) === "white" ? "Trắng" : "Đen";
    return score.value === 0
      ? `${side} đã chiếu hết`
      : `${side} chiếu hết trong ${Math.abs(score.value)} nước`;
  }
  const size = Math.abs(score.value);
  if (size < 30) return "Thế cờ cân bằng";
  const side = score.value > 0 ? "Trắng" : "Đen";
  if (size < 80) return `${side} nhỉnh hơn một chút`;
  if (size < 200) return `${side} có ưu thế rõ`;
  return `${side} có ưu thế thắng`;
}

export interface Judgement {
  verdict: Verdict;
  loss: number;
}

export function judgeMove(input: {
  mover: Side;
  before: Score;
  after: Score;
  best: string | null;
  played: string;
  inBook: boolean;
}): Judgement {
  const sign = input.mover === "white" ? 1 : -1;
  const loss = Math.max(
    0,
    sign * (winningChances(input.before) - winningChances(input.after)),
  );
  if (input.best === input.played) {
    return { verdict: input.inBook ? "book" : "best", loss: 0 };
  }
  if (loss >= VERDICT_THRESHOLDS.blunder) return { verdict: "blunder", loss };
  if (loss >= VERDICT_THRESHOLDS.mistake) return { verdict: "mistake", loss };
  if (loss >= VERDICT_THRESHOLDS.inaccuracy) {
    return { verdict: "inaccuracy", loss };
  }
  return { verdict: input.inBook ? "book" : "good", loss };
}

export function swing(before: Score, after: Score): string | null {
  if (before.type !== "cp" || after.type !== "cp") return null;
  const text = Math.abs((after.value - before.value) / 100).toFixed(2);
  if (text === "0.00") return text;
  return `${after.value > before.value ? "+" : "−"}${text}`;
}
