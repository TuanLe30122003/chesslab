import type { MarkColor } from "@/lib/analysis/tree";

export const ARROW_COLORS: Record<MarkColor, string> = {
  green: "#2f9e44",
  red: "#e03131",
  yellow: "#f2b705",
  blue: "#1c7ed6",
};

export const SQUARE_COLORS: Record<MarkColor, string> = {
  green: "rgb(47 158 68 / 0.62)",
  red: "rgb(224 49 49 / 0.62)",
  yellow: "rgb(242 183 5 / 0.66)",
  blue: "rgb(28 126 214 / 0.6)",
};

export const MARK_LABELS: Record<MarkColor, string> = {
  green: "Xanh lá",
  red: "Đỏ",
  yellow: "Vàng",
  blue: "Xanh dương",
};

export const ENGINE_ARROW = "#4aa3c7";
export const LEVEL_ARROW = "#9775fa";
