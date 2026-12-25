import { toStudyPayload } from "@/lib/analysis/study";
import {
  addEntry,
  createRepertoire,
  deleteEntry,
  deleteRepertoire,
  updateEntry,
} from "@/server/actions/repertoire";
import {
  createStudy,
  deleteStudy,
  describeStudy,
} from "@/server/actions/studies";
import type { RepertoireOption } from "@/server/repertoires";
import type { Library, PositionRefs } from "./types";

const KEEPALIVE_LIMIT = 60_000;

export const library: Library = {
  createStudy: (title, content) =>
    createStudy(title, content && toStudyPayload(content)),
  describeStudy,
  deleteStudy,
  createRepertoire,
  deleteRepertoire,
  addEntry,
  updateEntry,
  deleteEntry,

  saveStudy: async (id, version, content) => {
    const body = JSON.stringify({ version, content: toStudyPayload(content) });
    const response = await fetch(`/api/studies/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: body.length < KEEPALIVE_LIMIT,
    });
    if (response.status === 409 || response.status === 404) {
      return { status: "conflict" };
    }
    if (!response.ok) throw new Error(String(response.status));
    const saved = (await response.json()) as { version: string };
    return { status: "saved", version: saved.version };
  },

  repertoireOptions: async () => {
    const response = await fetch("/api/repertoires");
    if (!response.ok) throw new Error(String(response.status));
    return (await response.json()) as RepertoireOption[];
  },

  positionRefs: async (fen, signal) => {
    const response = await fetch(
      `/api/positions?fen=${encodeURIComponent(fen)}`,
      { signal },
    );
    return response.ok ? ((await response.json()) as PositionRefs) : null;
  },
};
