import { createStore } from "zustand/vanilla";
import type { StudyRecord } from "@/server/studies";
import { fromStudyPayload, toStudyPayload } from "./study";
import {
  createWorkbenchStore,
  type WorkbenchState,
  type WorkbenchStore,
} from "./workbench-store";

export type SaveStatus = "saved" | "dirty" | "saving" | "offline" | "conflict";

export interface StudySession {
  store: WorkbenchStore;
  status: ReturnType<typeof createStatus>;
  start: () => () => void;
  flush: () => Promise<void>;
  version: () => string;
}

const SAVE_DELAY = 800;
const RETRY_DELAY = 5000;
const KEEPALIVE_LIMIT = 60_000;

const createStatus = () =>
  createStore<{ status: SaveStatus }>()(() => ({ status: "saved" }));

const sessions = new Map<string, StudySession>();

const differs = (a: WorkbenchState, b: WorkbenchState) =>
  a.tree !== b.tree ||
  a.current !== b.current ||
  a.orientation !== b.orientation ||
  a.variations !== b.variations;

function createSession(record: StudyRecord): StudySession {
  const store = createWorkbenchStore(fromStudyPayload(record.payload));
  const status = createStatus();
  let version = record.version;
  let saved = store.getState();
  let timer: ReturnType<typeof setTimeout> | null = null;
  let running: Promise<void> | null = null;

  const mark = (next: SaveStatus) => status.setState({ status: next });

  const send = async () => {
    mark("saving");
    const sent = store.getState();
    const body = JSON.stringify({ version, content: toStudyPayload(sent) });
    try {
      const response = await fetch(`/api/studies/${record.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: body.length < KEEPALIVE_LIMIT,
      });
      if (response.status === 409 || response.status === 404) {
        mark("conflict");
        return;
      }
      if (!response.ok) throw new Error(String(response.status));
      version = ((await response.json()) as { version: string }).version;
      saved = sent;
      if (differs(store.getState(), sent)) {
        mark("dirty");
        schedule(SAVE_DELAY);
      } else mark("saved");
    } catch {
      mark("offline");
      schedule(RETRY_DELAY);
    }
  };

  const flush = async () => {
    if (timer) clearTimeout(timer);
    timer = null;
    if (running) await running;
    if (status.getState().status === "conflict") return;
    if (!differs(store.getState(), saved)) return;
    running = send().finally(() => {
      running = null;
    });
    await running;
  };

  const schedule = (delay: number) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void flush(), delay);
  };

  const start = () => {
    const unsubscribe = store.subscribe((state, previous) => {
      if (!differs(state, previous)) return;
      if (status.getState().status === "conflict") return;
      if (!running) mark("dirty");
      schedule(SAVE_DELAY);
    });
    const onHide = () => {
      if (document.visibilityState === "hidden") void flush();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onHide);
    return () => {
      unsubscribe();
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onHide);
      setTimeout(() => void flush(), 0);
    };
  };

  return { store, status, start, flush, version: () => version };
}

export function studySession(record: StudyRecord): StudySession {
  const known = sessions.get(record.id);
  if (known) {
    const { status } = known.status.getState();
    const newer = record.version > known.version();
    if (status !== "conflict" && !(status === "saved" && newer)) return known;
  }
  const session = createSession(record);
  sessions.set(record.id, session);
  return session;
}

export const forgetStudySession = (id: string) => sessions.delete(id);
