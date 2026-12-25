import { z } from "zod";
import { toStudyPayload } from "@/lib/analysis/study";
import type { WorkbenchContent } from "@/lib/analysis/workbench-store";
import { positionKey } from "@/lib/chess/position";
import { sideSchema, studySchema } from "@/server/schemas";

const STUDY_PREFIX = "chesslab-study:";
const REPERTOIRES_KEY = "chesslab-repertoires";

const studyFileSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  version: z.string(),
  fen: z.string(),
  notes: z.number(),
  keys: z.array(z.string()),
  payload: studySchema,
});

const repertoireFileSchema = z.object({
  nextEntry: z.number().int().min(1),
  repertoires: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      side: sideSchema,
      description: z.string(),
      entries: z.array(
        z.object({
          id: z.number().int(),
          kind: z.enum(["LINE", "POSITION"]),
          title: z.string(),
          eco: z.string().nullable(),
          sans: z.string(),
          fen: z.string(),
          notes: z.string(),
          learned: z.boolean(),
          favorite: z.boolean(),
          keyPlies: z.array(z.number()),
          group: z.string().nullable(),
        }),
      ),
    }),
  ),
});

export type StudyFile = z.infer<typeof studyFileSchema>;
export type RepertoireFile = z.infer<typeof repertoireFileSchema>;

export interface Snapshot {
  studies: StudyFile[];
  repertoires: RepertoireFile["repertoires"];
}

const parsed = new Map<string, { raw: string; value: unknown }>();
const listeners = new Set<() => void>();
let snapshot: Snapshot | null = null;

function read<T>(key: string, schema: z.ZodType<T>): T | null {
  const raw = localStorage.getItem(key);
  if (raw === null) {
    parsed.delete(key);
    return null;
  }
  const known = parsed.get(key);
  if (known?.raw === raw) return known.value as T | null;
  let value: T | null = null;
  try {
    value = schema.safeParse(JSON.parse(raw)).data ?? null;
  } catch {
    value = null;
  }
  parsed.set(key, { raw, value });
  return value;
}

const changed = () => {
  snapshot = null;
  for (const listener of listeners) listener();
};

function write(key: string, value: unknown) {
  const raw = JSON.stringify(value);
  localStorage.setItem(key, raw);
  parsed.set(key, { raw, value });
  changed();
}

export const describeContent = (content: WorkbenchContent) => {
  const nodes = Object.values(content.tree.nodes);
  return {
    fen: content.tree.nodes[content.current].fen,
    notes: nodes.filter((node) => node.comment).length,
    keys: [...new Set(nodes.map((node) => positionKey(node.fen)))],
    payload: toStudyPayload(content),
  };
};

export const readStudyFile = (id: string) =>
  read(`${STUDY_PREFIX}${id}`, studyFileSchema);

export const writeStudyFile = (file: StudyFile) =>
  write(`${STUDY_PREFIX}${file.id}`, file);

export function removeStudyFile(id: string) {
  localStorage.removeItem(`${STUDY_PREFIX}${id}`);
  changed();
}

export const readRepertoires = (): RepertoireFile =>
  read(REPERTOIRES_KEY, repertoireFileSchema) ?? {
    nextEntry: 1,
    repertoires: [],
  };

export const writeRepertoires = (file: RepertoireFile) =>
  write(REPERTOIRES_KEY, file);

export function readSnapshot(): Snapshot {
  if (snapshot && listeners.size > 0) return snapshot;
  const studies = Object.keys(localStorage)
    .filter((key) => key.startsWith(STUDY_PREFIX))
    .flatMap((key) => read(key, studyFileSchema) ?? [])
    .sort((a, b) => b.version.localeCompare(a.version));
  const repertoires = readRepertoires().repertoires.toSorted((a, b) =>
    b.side.localeCompare(a.side),
  );
  snapshot = { studies, repertoires };
  return snapshot;
}

const onStorage = (event: StorageEvent) => {
  if (
    event.key === null ||
    event.key === REPERTOIRES_KEY ||
    event.key.startsWith(STUDY_PREFIX)
  ) {
    changed();
  }
};

export function subscribe(listener: () => void) {
  if (listeners.size === 0) {
    snapshot = null;
    window.addEventListener("storage", onStorage);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}
