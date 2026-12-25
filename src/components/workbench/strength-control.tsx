"use client";

import { useState } from "react";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { useEngineStore } from "@/lib/engine/store";
import { ELO_PRESETS, ELO_RANGE } from "@/lib/engine/strength";
import { cn } from "@/lib/utils";

const STEP = 10;
const FULL = ELO_RANGE.max + STEP;

const LEVELS = [
  ...ELO_PRESETS.map((elo) => ({ elo, label: String(elo) })),
  { elo: null, label: "Tối đa" },
];

export function StrengthControl() {
  const elo = useEngineStore((state) => state.elo);
  const configure = useEngineStore((state) => state.configure);
  const [draft, setDraft] = useState<number | null>(null);
  const shown = draft ?? elo ?? FULL;

  const commit = (value: number) => {
    setDraft(null);
    configure({ elo: value > ELO_RANGE.max ? null : value });
  };

  return (
    <div className="space-y-2">
      <div className="flex justify-between text-sm">
        <Label id="engine-elo">Sức cờ</Label>
        <span className="tabular font-mono" data-testid="engine-elo">
          {shown > ELO_RANGE.max ? "Tối đa" : `${shown} Elo`}
        </span>
      </div>
      <Slider
        aria-labelledby="engine-elo"
        min={ELO_RANGE.min}
        max={FULL}
        step={STEP}
        value={[shown]}
        onValueChange={([value]) => setDraft(value)}
        onValueCommit={([value]) => commit(value)}
      />
      <div className="flex gap-1 pointer-coarse:pt-2" role="group" aria-label="Mức Elo">
        {LEVELS.map((level) => (
          <button
            key={level.label}
            type="button"
            aria-pressed={elo === level.elo}
            onClick={() => commit(level.elo ?? FULL)}
            className={cn(
              "tabular h-7 flex-auto transition-[scale] active:scale-95 pointer-coarse:h-11 pointer-coarse:text-[13px] rounded-md bg-secondary px-1.5 text-xs font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring",
              elo === level.elo &&
                "bg-primary text-primary-foreground hover:text-primary-foreground",
            )}
          >
            {level.label}
          </button>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">
        Chỉ đổi nước gợi ý trên bàn cờ, điểm số vẫn chính xác. Đây là Elo của
        Stockfish, không khớp hẳn với Chess.com hay Lichess.
      </p>
    </div>
  );
}
