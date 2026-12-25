import type { Side } from "@/lib/chess/position";
import {
  describeScore,
  formatScore,
  whitePercent,
  type Score,
} from "@/lib/engine/score";
import { cn } from "@/lib/utils";

export function EvalBar({
  score,
  orientation,
  slim = false,
}: {
  score: Score | null;
  orientation: Side;
  slim?: boolean;
}) {
  const percent = score ? whitePercent(score) : 50;
  const whiteAhead = percent >= 50;
  const labelAtBottom = whiteAhead === (orientation === "white");

  return (
    <div
      role="meter"
      aria-label="Thanh đánh giá"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(percent)}
      aria-valuetext={
        score ? `${formatScore(score)}, ${describeScore(score)}` : "Chưa có"
      }
      className={cn(
        "relative shrink-0 self-stretch overflow-hidden rounded-[4px] bg-[#3a3d38] ring-1 ring-border",
        slim ? "w-2.5" : "w-6",
      )}
    >
      <div
        className={cn(
          "absolute inset-x-0 h-full bg-[#f1f0ea] transition-transform duration-300 ease-out",
          orientation === "white" ? "bottom-0 origin-bottom" : "top-0 origin-top",
        )}
        style={{ transform: `scaleY(${percent / 100})` }}
      />
      <div className="absolute inset-x-0 top-1/2 h-px bg-primary/70" />
      {score && !slim && (
        <span
          className={cn(
            "tabular absolute inset-x-0 text-center font-mono text-[9.5px] leading-none font-semibold",
            labelAtBottom ? "bottom-1.5" : "top-1.5",
            whiteAhead ? "text-[#2b2e28]" : "text-[#f1f0ea]",
          )}
        >
          {formatScore(score).replace(/^[+−]/, "").replace(/(\.\d)\d$/, "$1")}
        </span>
      )}
    </div>
  );
}
