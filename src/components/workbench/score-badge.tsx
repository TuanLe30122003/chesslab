import { formatScore, type Score } from "@/lib/engine/score";
import { cn } from "@/lib/utils";

export function ScoreBadge({ score, large }: { score: Score; large?: boolean }) {
  const whiteAhead =
    score.type === "cp" ? score.value >= 0 : formatScore(score)[0] !== "−";
  return (
    <span
      className={cn(
        "tabular inline-flex shrink-0 items-center justify-center rounded-[4px] font-mono font-semibold",
        large ? "h-8 min-w-16 px-2 text-base" : "h-5 min-w-12 px-1 text-xs",
        whiteAhead
          ? "bg-[#f1f0ea] text-[#23261f]"
          : "bg-[#3a3d38] text-[#f1f0ea] ring-1 ring-border",
      )}
    >
      {formatScore(score)}
    </span>
  );
}
