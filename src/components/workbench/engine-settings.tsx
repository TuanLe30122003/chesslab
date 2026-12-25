"use client";

import { Settings2 } from "lucide-react";
import type { ComponentProps } from "react";
import { EnableThreads } from "@/components/offline/enable-threads";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import {
  DEPTH_RANGE,
  MULTIPV_RANGE,
  useEngineStore,
} from "@/lib/engine/store";
import {
  threadsAvailable,
  VARIANTS,
  type EnginePower,
  type VariantPreference,
} from "@/lib/engine/variants";
import { asset, STATIC_SITE } from "@/lib/site";
import { StrengthControl } from "./strength-control";

const POWER_LABELS: Record<EnginePower, string> = {
  light: "Nhẹ: 1 luồng, 16 MB",
  balanced: "Cân bằng: 2 luồng, 64 MB",
  strong: "Mạnh: tối đa 6 luồng, 256 MB",
};

function SettingsButton(props: ComponentProps<typeof Button>) {
  return (
    <Button variant="ghost" size="icon" aria-label="Cài đặt engine" {...props}>
      <Settings2 />
    </Button>
  );
}

function SettingsFields() {
  const depth = useEngineStore((state) => state.depth);
  const multipv = useEngineStore((state) => state.multipv);
  const power = useEngineStore((state) => state.power);
  const preference = useEngineStore((state) => state.preference);
  const variant = useEngineStore((state) => state.variant);
  const threads = useEngineStore((state) => state.threads);
  const configure = useEngineStore((state) => state.configure);

  return (
    <div className="space-y-4">
      <StrengthControl />
      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <Label id="engine-depth">Độ sâu</Label>
          <span className="tabular font-mono">{depth}</span>
        </div>
        <Slider
          aria-labelledby="engine-depth"
          min={DEPTH_RANGE.min}
          max={DEPTH_RANGE.max}
          step={1}
          value={[depth]}
          onValueChange={([value]) => configure({ depth: value })}
        />
      </div>
      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <Label id="engine-multipv">Số biến thể (MultiPV)</Label>
          <span className="tabular font-mono">{multipv}</span>
        </div>
        <Slider
          aria-labelledby="engine-multipv"
          min={MULTIPV_RANGE.min}
          max={MULTIPV_RANGE.max}
          step={1}
          value={[multipv]}
          onValueChange={([value]) => configure({ multipv: value })}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="engine-power">Tài nguyên máy</Label>
        <Select
          value={power}
          onValueChange={(value) => configure({ power: value as EnginePower })}
        >
          <SelectTrigger id="engine-power" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(POWER_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="engine-variant">Phiên bản engine</Label>
        <Select
          value={preference}
          onValueChange={(value) =>
            configure({ preference: value as VariantPreference })
          }
        >
          <SelectTrigger id="engine-variant" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="auto">Tự chọn theo thiết bị</SelectItem>
            {Object.entries(VARIANTS)
              .filter(
                ([, { threaded }]) =>
                  !threaded || threadsAvailable(),
              )
              .map(([value, { label }]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">
          Đang dùng: {VARIANTS[variant].label}
          {threads > 1 ? ` (${threads} luồng)` : ""}
        </p>
        {STATIC_SITE && <EnableThreads />}
        <p className="text-xs text-muted-foreground">
          Stockfish là phần mềm tự do,{" "}
          <a
            className="underline hover:text-foreground"
            href={asset("/engine/COPYING.txt")}
            target="_blank"
            rel="noreferrer"
          >
            giấy phép GPL-3.0
          </a>
          ,{" "}
          <a
            className="underline hover:text-foreground"
            href="https://github.com/nmrugg/stockfish.js"
            target="_blank"
            rel="noreferrer"
          >
            mã nguồn
          </a>
          .
        </p>
      </div>
    </div>
  );
}

export function EngineSettings({ sheet }: { sheet: boolean }) {
  if (sheet) {
    return (
      <BottomSheet title="Cài đặt engine" trigger={<SettingsButton />}>
        <SettingsFields />
      </BottomSheet>
    );
  }
  return (
    <Popover>
      <PopoverTrigger asChild>
        <SettingsButton />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80">
        <SettingsFields />
      </PopoverContent>
    </Popover>
  );
}
