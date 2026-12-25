import { create } from "zustand";
import { persist } from "zustand/middleware";
import { playUci, positionKey } from "../chess/position";
import { lookupAnalyses, rememberAnalysis } from "./cache-client";
import { Engine } from "./engine";
import {
  mergeEval,
  satisfies,
  terminalEval,
  type EvalLine,
  type PositionEval,
} from "./evaluation";
import { nextTask, type Task } from "./scheduler";
import { pickKey, type LevelPick } from "./strength";
import type { InfoLine } from "./uci";
import {
  resolveVariant,
  resourcesFor,
  threadsAvailable,
  VARIANTS,
  type EnginePower,
  type EngineVariant,
  type VariantPreference,
} from "./variants";

export type EngineStatus = "off" | "loading" | "ready" | "error";

export interface LiveSearch {
  key: string;
  depth: number;
  target: number;
  nps: number;
  lines: EvalLine[];
}

interface EngineSettings {
  enabled: boolean;
  depth: number;
  multipv: number;
  elo: number | null;
  power: EnginePower;
  preference: VariantPreference;
}

export interface EngineState extends EngineSettings {
  status: EngineStatus;
  error: string | null;
  variant: EngineVariant;
  threads: number;
  evaluations: Record<string, PositionEval>;
  picks: Record<string, LevelPick>;
  live: LiveSearch | null;
  surveying: boolean;
  configure: (patch: Partial<EngineSettings>) => void;
}

export const DEPTH_RANGE = { min: 8, max: 30 } as const;
export const MULTIPV_RANGE = { min: 1, max: 5 } as const;

const LIVE_INTERVAL = 120;
const EVALUATION_LIMIT = 4000;

export const useEngineStore = create<EngineState>()(
  persist(
    (set) => ({
      enabled: true,
      depth: 18,
      multipv: 3,
      elo: null,
      power: "balanced",
      preference: "auto",
      status: "off",
      error: null,
      variant: "lite-single",
      threads: 1,
      evaluations: {},
      picks: {},
      live: null,
      surveying: false,
      configure: (patch) => {
        set(patch);
        if ("power" in patch || "preference" in patch) restart();
        else pump();
      },
    }),
    {
      name: "chesslab-engine",
      skipHydration: true,
      partialize: ({ enabled, depth, multipv, elo, power, preference }) => ({
        enabled,
        depth,
        multipv,
        elo,
        power,
        preference,
      }),
    },
  ),
);

interface Context {
  current: string;
  line: string[];
}

let engine: Engine | null = null;
let context: Context | null = null;
let running: Task | null = null;
let lookups = 0;
let checked = new Set<string>();
let liveTimer: ReturnType<typeof setTimeout> | null = null;
let liveNext: LiveSearch | null = null;
const lineRequests = new Set<{ lines: number }>();

const { getState: get, setState: set } = useEngineStore;

const toEvalLines = (lines: InfoLine[]): EvalLine[] =>
  lines.map(({ score, depth, pv }) => ({ score, depth, pv: pv.slice(0, 16) }));

const linesWanted = () =>
  Math.max(get().multipv, ...[...lineRequests].map(({ lines }) => lines));

const cacheId = () => VARIANTS[get().variant].cacheId;

function store(updates: Iterable<[string, PositionEval, boolean]>) {
  const evaluations = { ...get().evaluations };
  let changed = false;
  for (const [key, evaluation, completed] of updates) {
    const merged = mergeEval(evaluations[key], evaluation, completed);
    if (merged !== evaluations[key]) {
      evaluations[key] = merged;
      changed = true;
    }
  }
  if (!changed) return;
  const keys = Object.keys(evaluations);
  if (keys.length > EVALUATION_LIMIT) {
    const keep = new Set(context?.line.map(positionKey));
    for (const key of keys.slice(0, keys.length - EVALUATION_LIMIT)) {
      if (!keep.has(key)) {
        delete evaluations[key];
        checked.delete(key);
      }
    }
  }
  set({ evaluations });
}

function publishLive(live: LiveSearch | null) {
  liveNext = live;
  if (live === null) {
    if (liveTimer) clearTimeout(liveTimer);
    liveTimer = null;
    if (get().live) set({ live: null });
    return;
  }
  liveTimer ??= setTimeout(() => {
    liveTimer = null;
    if (liveNext) set({ live: liveNext });
  }, LIVE_INTERVAL);
}

function ensureEngine(): Engine {
  if (engine) return engine;
  const { preference, power } = get();
  const variant = resolveVariant(preference, threadsAvailable());
  const { threads, hash } = resourcesFor(
    power,
    variant,
    navigator.hardwareConcurrency || 2,
  );
  if (VARIANTS[variant].cacheId !== cacheId()) {
    checked = new Set();
    set({ evaluations: {}, picks: {} });
  }
  set({ status: "loading", error: null, variant, threads });
  engine = new Engine({
    url: VARIANTS[variant].url,
    threads,
    hash,
    onReady: () => set({ status: "ready" }),
    onError: (message) => {
      disposeEngine();
      set({ status: "error", error: message });
    },
  });
  return engine;
}

function disposeEngine() {
  const previous = engine;
  engine = null;
  running = null;
  previous?.dispose();
  publishLive(null);
  set({ status: "off", surveying: false });
}

function restart() {
  disposeEngine();
  pump();
}

async function pickMove(task: Task, elo: number) {
  const worker = ensureEngine();
  running = task;
  set({ surveying: false });
  publishLive(null);
  const { best, completed } = await worker.search({
    fen: task.fen,
    depth: task.depth,
    multipv: task.multipv,
    elo,
  });
  if (worker !== engine || running !== task) return;
  running = null;
  const move = completed && best ? playUci(task.fen, best) : null;
  if (!move) return;
  const terminal = terminalEval(move.fen);
  if (terminal) store([[positionKey(move.fen), terminal, true]]);
  set(({ picks }) => ({
    picks: {
      ...picks,
      [pickKey(task.key, elo)]: { uci: move.uci, fen: move.fen },
    },
  }));
  pump();
}

async function run(task: Task) {
  const worker = ensureEngine();
  running = task;
  set({ surveying: task.purpose === "survey" });
  if (task.purpose === "survey") publishLive(null);

  const result = await worker.search({
    fen: task.fen,
    depth: task.depth,
    multipv: task.multipv,
    onUpdate: (lines) => {
      if (task.purpose === "survey" || running !== task) return;
      publishLive({
        key: task.key,
        depth: lines[0].depth,
        target: get().depth,
        nps: lines[0].nps,
        lines: toEvalLines(lines),
      });
    },
  });

  if (worker !== engine) return;
  if (result.lines.length > 0) {
    const evaluation: PositionEval = {
      lines: toEvalLines(result.lines),
      best: result.lines[0].pv[0] ?? result.best,
      depth: result.completed ? task.depth : result.lines[0].depth,
      multipv: task.multipv,
      source: "engine",
    };
    store([[task.key, evaluation, result.completed]]);
    if (result.completed) rememberAnalysis(cacheId(), task.key, evaluation);
  }
  if (running === task) {
    running = null;
    if (result.completed && result.lines.length === 0) return;
    pump();
  }
}

function pump() {
  const state = get();
  if (!context || !state.enabled) {
    running = null;
    engine?.stop();
    publishLive(null);
    if (state.surveying) set({ surveying: false });
    return;
  }
  if (state.status === "error") return;

  const task = nextTask({
    current: context.current,
    line: context.line,
    evaluations: state.evaluations,
    depth: state.depth,
    multipv: linesWanted(),
    elo: state.elo,
    picks: state.picks,
    surveyAllowed: lookups === 0,
  });
  if (!task) {
    running = null;
    engine?.stop();
    publishLive(null);
    if (state.surveying) set({ surveying: false });
    return;
  }
  if (
    running &&
    running.key === task.key &&
    running.multipv === task.multipv &&
    running.depth === task.depth &&
    running.elo === task.elo
  ) {
    return;
  }
  void (task.elo === null ? run(task) : pickMove(task, task.elo));
}

async function lookup(keys: string[]) {
  lookups += 1;
  const id = cacheId();
  const found = await lookupAnalyses(id, keys);
  lookups -= 1;
  if (id === cacheId()) {
    store([...found].map(([key, evaluation]) => [key, evaluation, false]));
  }
  pump();
}

export function setEngineContext(next: Context | null) {
  context = next;
  if (!next) {
    pump();
    return;
  }
  const fens = new Map(
    [next.current, ...next.line].map((fen) => [positionKey(fen), fen]),
  );
  const unseen = [...fens].filter(([key]) => !checked.has(key));
  for (const [key] of unseen) checked.add(key);

  const terminal = unseen.flatMap(
    ([key, fen]): [string, PositionEval, boolean][] => {
      const evaluation = terminalEval(fen);
      return evaluation ? [[key, evaluation, true]] : [];
    },
  );
  if (terminal.length > 0) store(terminal);

  const finished = new Set(terminal.map(([key]) => key));
  const pendingKeys = unseen
    .map(([key]) => key)
    .filter((key) => !finished.has(key));
  if (pendingKeys.length > 0) void lookup(pendingKeys);
  pump();
}

export function requestLines(lines: number) {
  const request = { lines };
  lineRequests.add(request);
  pump();
  return () => {
    lineRequests.delete(request);
    pump();
  };
}

export function analysed(key: string, limit: number): Promise<void> {
  const isDone = ({ enabled, status, evaluations, depth }: EngineState) =>
    !enabled || status === "error" || satisfies(evaluations[key], depth, 1);
  return new Promise((resolve) => {
    if (isDone(get())) return resolve();
    const finish = () => {
      clearTimeout(timer);
      stop();
      resolve();
    };
    const timer = setTimeout(finish, limit);
    const stop = useEngineStore.subscribe((state) => {
      if (isDone(state)) finish();
    });
  });
}

export function pickAgain() {
  const { elo, picks } = get();
  if (!context || elo === null) return;
  const { [pickKey(positionKey(context.current), elo)]: previous, ...rest } =
    picks;
  if (previous) set({ picks: rest });
  pump();
}

export function retryEngine() {
  set({ status: "off", error: null });
  restart();
}
