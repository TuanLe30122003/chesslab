import { asset } from "../site";

export type EngineVariant = "lite-single" | "lite" | "full";
export type VariantPreference = "auto" | EngineVariant;
export type EnginePower = "light" | "balanced" | "strong";

interface VariantInfo {
  url: string;
  cacheId: string;
  threaded: boolean;
  label: string;
}

export const VARIANTS: Record<EngineVariant, VariantInfo> = {
  "lite-single": {
    url: asset("/engine/stockfish-19-lite-single.js"),
    cacheId: "sf19-lite",
    threaded: false,
    label: "Stockfish 19 Lite, 1 luồng",
  },
  lite: {
    url: asset("/engine/stockfish-19-lite.js"),
    cacheId: "sf19-lite",
    threaded: true,
    label: "Stockfish 19 Lite, đa luồng",
  },
  full: {
    url: asset("/engine/stockfish-19.js"),
    cacheId: "sf19-full",
    threaded: true,
    label: "Stockfish 19 đầy đủ (99 MB)",
  },
};

export const threadsAvailable = () =>
  globalThis.crossOriginIsolated === true &&
  typeof SharedArrayBuffer !== "undefined";

export function resolveVariant(
  preference: VariantPreference,
  threads: boolean,
): EngineVariant {
  if (!threads) return "lite-single";
  return preference === "auto" ? "lite" : preference;
}

export function resourcesFor(
  power: EnginePower,
  variant: EngineVariant,
  cores: number,
): { threads: number; hash: number } {
  const hash = { light: 16, balanced: 64, strong: 256 }[power];
  if (!VARIANTS[variant].threaded) return { threads: 1, hash };
  const usable = Math.max(1, cores - 2);
  const wanted = { light: 1, balanced: 2, strong: 6 }[power];
  return { threads: Math.min(wanted, usable), hash };
}
