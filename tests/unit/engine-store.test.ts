import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { positionKey, START_FEN } from "@/lib/chess/position";
import { pickKey } from "@/lib/engine/strength";

class ScriptedWorker {
  static sent: string[] = [];
  onmessage: ((event: { data: string }) => void) | null = null;
  private limited = false;

  postMessage(command: string) {
    ScriptedWorker.sent.push(command);
    if (command === "uci") this.reply("uciok");
    if (command === "isready") this.reply("readyok");
    if (command.includes("UCI_LimitStrength")) {
      this.limited = command.endsWith("true");
    }
    const depth = command.match(/^go depth (\d+)/)?.[1];
    if (depth) {
      this.reply(
        `info depth ${depth} multipv 1 score cp 20 nodes 1 pv e2e4\nbestmove ${this.limited ? "a2a3" : "e2e4"}`,
      );
    }
  }

  terminate() {}

  private reply(data: string) {
    queueMicrotask(() => this.onmessage?.({ data }));
  }
}

const posted: string[] = [];

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("Worker", ScriptedWorker);
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_url: string, init: { body: string }) => {
      posted.push(init.body);
      return { ok: true, status: 200, json: async () => ({ analyses: [] }) };
    }),
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("keeps limited moves out of the scores and out of the cache", async () => {
  const { setEngineContext, useEngineStore } = await import(
    "@/lib/engine/store"
  );
  const key = positionKey(START_FEN);
  setEngineContext({ current: START_FEN, line: [START_FEN] });
  await vi.advanceTimersByTimeAsync(3000);
  const before = useEngineStore.getState().evaluations[key];
  expect(before).toMatchObject({ best: "e2e4", depth: 18 });

  for (const elo of [1320, 1800, 3190]) {
    useEngineStore.getState().configure({ elo });
    await vi.advanceTimersByTimeAsync(3000);
    const { evaluations, picks } = useEngineStore.getState();
    expect(picks[pickKey(key, elo)].uci).toBe("a2a3");
    expect(evaluations[key]).toEqual(before);
  }

  expect(ScriptedWorker.sent).toContain("setoption name UCI_Elo value 1320");
  expect(posted.join("")).toContain('"best":"e2e4"');
  expect(posted.join("")).not.toContain("a2a3");
});
