import { STATIC_SITE } from "../site";
import type { EvalLine, PositionEval } from "./evaluation";

export interface CachedAnalysis {
  key: string;
  depth: number;
  multipv: number;
  best: string | null;
  lines: EvalLine[];
}

const FLUSH_DELAY = 1500;
const BATCH_LIMIT = 100;

let available = !STATIC_SITE;
let timer: ReturnType<typeof setTimeout> | null = null;
const outbox = new Map<string, CachedAnalysis & { engine: string }>();

const post = async (url: string, body: unknown): Promise<unknown> => {
  if (!available) return null;
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (response.status === 503) available = false;
    return response.ok ? await response.json() : null;
  } catch {
    available = false;
    return null;
  }
};

export async function lookupAnalyses(
  engine: string,
  keys: string[],
): Promise<Map<string, PositionEval>> {
  const found = new Map<string, PositionEval>();
  for (let start = 0; start < keys.length; start += BATCH_LIMIT) {
    const reply = (await post("/api/analysis/lookup", {
      engine,
      keys: keys.slice(start, start + BATCH_LIMIT),
    })) as { analyses: CachedAnalysis[] } | null;
    for (const item of reply?.analyses ?? []) {
      found.set(item.key, {
        lines: item.lines,
        best: item.best,
        depth: item.depth,
        multipv: item.multipv,
        source: "cache",
      });
    }
  }
  return found;
}

async function flush() {
  timer = null;
  const items = [...outbox.values()].slice(0, BATCH_LIMIT);
  for (const item of items) outbox.delete(`${item.engine}|${item.key}`);
  if (items.length > 0) await post("/api/analysis", { analyses: items });
  if (outbox.size > 0) schedule();
}

function schedule() {
  timer ??= setTimeout(() => void flush(), FLUSH_DELAY);
}

export function rememberAnalysis(
  engine: string,
  key: string,
  evaluation: PositionEval,
) {
  if (!available || evaluation.source !== "engine") return;
  outbox.set(`${engine}|${key}`, {
    engine,
    key,
    depth: evaluation.depth,
    multipv: evaluation.multipv,
    best: evaluation.best,
    lines: evaluation.lines,
  });
  schedule();
}
