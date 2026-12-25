import { afterEach, describe, expect, it, vi } from "vitest";
import {
  analysisStore,
  saveAnalysisNow,
  startAnalysisSession,
} from "@/lib/analysis/analysis-session";

afterEach(() => vi.unstubAllGlobals());

describe("saving the analysis", () => {
  it("does not wait when asked to save at once", () => {
    const saved = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => saved.set(key, value),
      removeItem: (key: string) => saved.delete(key),
    });
    vi.stubGlobal("document", new EventTarget());
    vi.stubGlobal("window", new EventTarget());
    const stop = startAnalysisSession();
    analysisStore.getState().playUciLine(["e2e4", "c7c5"]);
    expect(saved.size).toBe(0);
    saveAnalysisNow();
    expect(saved.get("chesslab-analysis")).toContain("1. e4 c5");
    saved.clear();
    saveAnalysisNow();
    expect(saved.size).toBe(0);
    stop();
  });
});
