import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { playUci, positionKey, START_FEN } from "@/lib/chess/position";
import { parseMoves } from "@/lib/chess/notation";
import { Engine } from "@/lib/engine/engine";
import {
  mergeEval,
  terminalEval,
  type PositionEval,
} from "@/lib/engine/evaluation";
import { nextTask } from "@/lib/engine/scheduler";
import {
  describeScore,
  formatScore,
  judgeMove,
  winningChances,
  type Score,
} from "@/lib/engine/score";
import { behindBest, pickKey, pickScore } from "@/lib/engine/strength";
import { parseBestMove, parseInfo } from "@/lib/engine/uci";
import {
  resolveVariant,
  resourcesFor,
  threadsAvailable,
} from "@/lib/engine/variants";

const cp = (value: number): Score => ({ type: "cp", value });

const evaluation = (depth: number, multipv = 1): PositionEval => ({
  lines: [{ score: cp(20), depth, pv: ["e2e4"] }],
  best: "e2e4",
  depth,
  multipv,
  source: "engine",
});

describe("UCI parsing", () => {
  const line =
    "info depth 18 seldepth 32 multipv 2 score cp -11 nodes 1199162 nps 1304855 hashfull 416 time 919 pv f8c5 c2c3";

  it("reports scores from White's point of view", () => {
    expect(parseInfo(line, "white")?.score).toEqual(cp(-11));
    expect(parseInfo(line, "black")?.score).toEqual(cp(11));
  });

  it("reads depth, multipv, speed and the principal variation", () => {
    expect(parseInfo(line, "white")).toMatchObject({
      depth: 18,
      multipv: 2,
      nps: 1304855,
      pv: ["f8c5", "c2c3"],
    });
  });

  it("reads mate scores and skips lines without a variation", () => {
    expect(
      parseInfo("info depth 9 score mate -3 nodes 1 pv a1a2", "black")?.score,
    ).toEqual({ type: "mate", value: 3 });
    expect(parseInfo("info depth 9 currmove e2e4", "white")).toBeNull();
    expect(parseInfo("info string NNUE", "white")).toBeNull();
  });

  it("reads bestmove", () => {
    expect(parseBestMove("bestmove e2e4 ponder e7e5")).toBe("e2e4");
    expect(parseBestMove("bestmove (none)")).toBeNull();
    expect(parseBestMove("info depth 1")).toBeUndefined();
  });
});

describe("scores", () => {
  it("formats pawns and mates", () => {
    expect(formatScore(cp(35))).toBe("+0.35");
    expect(formatScore(cp(-120))).toBe("−1.20");
    expect(formatScore(cp(0))).toBe("0.00");
    expect(formatScore({ type: "mate", value: -4 })).toBe("−M4");
  });

  it("credits a delivered mate to the side that gave it", () => {
    const mated = parseMoves("f3 e5 g4 Qh4").fen;
    const score = terminalEval(mated)?.lines[0].score as Score;
    expect(winningChances(score)).toBe(-1);
    expect(describeScore(score)).toBe("Đen đã chiếu hết");
  });

  const judge = (before: Score, after: Score, mover: "white" | "black") =>
    judgeMove({
      mover,
      before,
      after,
      best: "a2a3",
      played: "h2h4",
      inBook: false,
    }).verdict;

  it("judges moves by lost winning chances for the side that moved", () => {
    expect(judge(cp(30), cp(20), "white")).toBe("good");
    expect(judge(cp(30), cp(-40), "white")).toBe("inaccuracy");
    expect(judge(cp(30), cp(-100), "white")).toBe("mistake");
    expect(judge(cp(30), cp(-300), "white")).toBe("blunder");
    expect(judge(cp(30), cp(300), "black")).toBe("blunder");
    expect(judge(cp(30), cp(-300), "black")).toBe("good");
  });

  it("does not punish a slower win in an already winning position", () => {
    expect(judge(cp(1500), cp(900), "white")).toBe("good");
  });

  it("still flags a bad move that happens to be in the book", () => {
    const base = { mover: "white", best: "a2a3", played: "h2h4" } as const;
    expect(
      judgeMove({ ...base, before: cp(20), after: cp(10), inBook: true }).verdict,
    ).toBe("book");
    expect(
      judgeMove({ ...base, before: cp(20), after: cp(-250), inBook: true })
        .verdict,
    ).toBe("blunder");
  });
});

describe("evaluation cache", () => {
  it("never replaces a deeper result with a shallower one", () => {
    const deep = evaluation(18, 3);
    expect(mergeEval(deep, evaluation(12, 3), true)).toBe(deep);
    const deeper = evaluation(22, 1);
    expect(mergeEval(deep, deeper, true)).toBe(deeper);
  });

  it("accepts more lines once a search has completed", () => {
    const old = evaluation(18, 1);
    const wider = evaluation(14, 5);
    expect(mergeEval(old, wider, false)).toBe(old);
    expect(mergeEval(old, wider, true)).toBe(wider);
  });
});

describe("nextTask", () => {
  const moves = parseMoves("e4 e5 Nf3 Nc6").moves;
  const line = [START_FEN, ...moves.map((move) => move.fen)];
  const base = {
    current: line[2],
    line,
    depth: 20,
    multipv: 3,
    elo: null,
    picks: {},
    surveyAllowed: true,
  };

  it("looks at the current position first, then neighbours, then deepens", () => {
    const evaluations: Record<string, PositionEval> = {};
    const order: string[] = [];
    for (let step = 0; step < 20; step += 1) {
      const task = nextTask({ ...base, evaluations });
      if (!task) break;
      order.push(`${line.indexOf(task.fen)}:${task.purpose}:${task.depth}`);
      evaluations[task.key] = evaluation(task.depth, task.multipv);
    }
    expect(order).toEqual([
      "2:current:14",
      "1:survey:14",
      "3:survey:14",
      "0:survey:14",
      "4:survey:14",
      "2:deepen:20",
    ]);
  });

  it("asks for the limited move right after the first look", () => {
    const key = positionKey(line[2]);
    const evaluations = { [key]: evaluation(14, 3) };
    expect(nextTask({ ...base, evaluations, elo: 1600 })).toMatchObject({
      key,
      elo: 1600,
      purpose: "pick",
    });
    const picks = {
      [pickKey(key, 1600)]: { uci: "e2e4", fen: line[3] },
    };
    expect(nextTask({ ...base, evaluations, elo: 1600, picks })).toMatchObject({
      key: positionKey(line[1]),
      elo: null,
      purpose: "survey",
    });
    expect(nextTask({ ...base, evaluations, elo: 2000, picks })).toMatchObject({
      elo: 2000,
      purpose: "pick",
    });
  });

  it("grades a limited move the engine did not list", () => {
    const key = positionKey(line[2]);
    const after = playUci(line[2], "a2a3")!.fen;
    const picks = { [pickKey(key, 1600)]: { uci: "a2a3", fen: after } };
    const evaluations: Record<string, PositionEval> = {
      [key]: evaluation(14, 3),
    };
    const input = { ...base, evaluations, elo: 1600, picks };
    expect(nextTask(input)).toMatchObject({ fen: after, elo: null, depth: 14 });
    expect(pickScore(picks[pickKey(key, 1600)], evaluations[key], evaluations)).toBeNull();
    evaluations[positionKey(after)] = {
      ...evaluation(14, 1),
      lines: [{ score: cp(-35), depth: 14, pv: ["d7d5"] }],
    };
    expect(
      pickScore(picks[pickKey(key, 1600)], evaluations[key], evaluations),
    ).toEqual(cp(-35));
    expect(behindBest(line[2], cp(20), cp(-35))).toBe(55);
    expect(behindBest(line[1], cp(20), cp(-35))).toBe(0);
  });

  it("leaves finished games alone at every level", () => {
    const mate = parseMoves("f3 e5 g4 Qh4").moves.at(-1)!.fen;
    const evaluations = { [positionKey(mate)]: terminalEval(mate)! };
    expect(
      nextTask({ ...base, current: mate, line: [mate], evaluations, elo: 1600 }),
    ).toBeNull();
  });

  it("does nothing when everything is already cached", () => {
    const evaluations = Object.fromEntries(
      line.map((fen) => [positionKey(fen), evaluation(20, 3)]),
    );
    expect(nextTask({ ...base, evaluations })).toBeNull();
  });
});

describe("engine variants", () => {
  it("uses the single-threaded build without cross-origin isolation", () => {
    expect(resolveVariant("auto", false)).toBe("lite-single");
    expect(resolveVariant("full", false)).toBe("lite-single");
    expect(resolveVariant("auto", true)).toBe("lite");
  });

  it("needs shared memory as well as isolation, unlike iOS 27 reports", () => {
    vi.stubGlobal("crossOriginIsolated", true);
    expect(threadsAvailable()).toBe(true);
    vi.stubGlobal("SharedArrayBuffer", undefined);
    expect(threadsAvailable()).toBe(false);
    vi.unstubAllGlobals();
    expect(threadsAvailable()).toBe(false);
  });

  it("leaves cores free for the interface", () => {
    expect(resourcesFor("strong", "lite", 4).threads).toBe(2);
    expect(resourcesFor("strong", "lite", 10).threads).toBe(6);
    expect(resourcesFor("strong", "lite-single", 10).threads).toBe(1);
    expect(resourcesFor("light", "lite", 1).threads).toBe(1);
  });
});

class FakeWorker {
  static latest: FakeWorker;
  sent: string[] = [];
  terminated = false;
  onmessage: ((event: { data: string }) => void) | null = null;
  onerror: ((event: { message: string }) => void) | null = null;

  constructor() {
    FakeWorker.latest = this;
  }

  postMessage(command: string) {
    this.sent.push(command);
  }

  terminate() {
    this.terminated = true;
  }

  emit(data: string) {
    this.onmessage?.({ data });
  }
}

describe("Engine", () => {
  beforeEach(() => vi.stubGlobal("Worker", FakeWorker));
  afterEach(() => vi.unstubAllGlobals());

  const start = () => {
    const engine = new Engine({
      url: "/engine.js",
      threads: 2,
      hash: 64,
      onReady: () => {},
      onError: () => {},
    });
    const worker = FakeWorker.latest;
    worker.emit("uciok");
    worker.emit("readyok");
    return { engine, worker };
  };

  const goes = (worker: FakeWorker) =>
    worker.sent.filter((command) => command.startsWith("go")).length;

  it("follows the UCI handshake", () => {
    const { worker } = start();
    expect(worker.sent).toEqual([
      "uci",
      "setoption name Threads value 2",
      "setoption name Hash value 64",
      "isready",
    ]);
  });

  it("waits for bestmove before starting the next search", async () => {
    const { engine, worker } = start();
    const first = engine.search({ fen: START_FEN, depth: 20, multipv: 1 });
    const second = engine.search({ fen: "second w", depth: 20, multipv: 1 });
    const third = engine.search({ fen: "third w", depth: 20, multipv: 1 });
    expect(goes(worker)).toBe(1);
    expect(worker.sent.filter((command) => command === "stop")).toHaveLength(1);

    worker.emit("info depth 9 multipv 1 score cp 900 nodes 1 pv a2a3");
    worker.emit("bestmove e2e4");
    expect((await first).completed).toBe(false);
    expect((await first).lines).toEqual([]);
    expect((await second).completed).toBe(false);
    expect(goes(worker)).toBe(2);
    expect(worker.sent.at(-2)).toBe("position fen third w");

    worker.emit("info depth 20 multipv 1 score cp 12 nodes 1 pv d2d4");
    worker.emit("bestmove d2d4");
    expect(await third).toMatchObject({ completed: true, best: "d2d4" });
  });

  it("limits its strength only for the searches that ask for it", async () => {
    const { engine, worker } = start();
    const request = { fen: START_FEN, depth: 12, multipv: 1 };
    const settle = async (search: Promise<unknown>) => {
      worker.emit("bestmove e2e4");
      await search;
    };
    await settle(engine.search(request));
    expect(worker.sent.join("\n")).not.toContain("UCI_");

    let from = worker.sent.length;
    await settle(engine.search({ ...request, elo: 1600 }));
    expect(worker.sent.slice(from)).toEqual([
      "setoption name UCI_LimitStrength value true",
      "setoption name UCI_Elo value 1600",
      "ucinewgame",
      `position fen ${START_FEN}`,
      "go depth 12",
    ]);

    from = worker.sent.length;
    await settle(engine.search(request));
    expect(worker.sent.slice(from)).toEqual([
      "setoption name UCI_LimitStrength value false",
      `position fen ${START_FEN}`,
      "go depth 12",
    ]);
  });

  it("releases pending searches when disposed", async () => {
    const { engine, worker } = start();
    const search = engine.search({ fen: START_FEN, depth: 20, multipv: 1 });
    engine.dispose();
    expect((await search).completed).toBe(false);
    expect(worker.terminated).toBe(true);
  });
});
