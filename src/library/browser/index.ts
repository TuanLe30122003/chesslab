import { createTree, ROOT_ID } from "@/lib/analysis/tree";
import type { WorkbenchContent } from "@/lib/analysis/workbench-store";
import { finalFen } from "@/lib/chess/notation";
import { positionKey, START_FEN } from "@/lib/chess/position";
import type { ActionResult } from "@/server/actions/result";
import {
  entryPatchSchema,
  entrySchema,
  sideSchema,
  studySchema,
  textSchema,
  titleSchema,
} from "@/server/schemas";
import type { Library } from "../types";
import {
  describeContent,
  readRepertoires,
  readSnapshot,
  readStudyFile,
  removeStudyFile,
  writeRepertoires,
  writeStudyFile,
  type RepertoireFile,
} from "./store";

const REFS_LIMIT = 10;

const INVALID = { ok: false, error: "Dữ liệu không hợp lệ." } as const;
const MISSING = {
  ok: false,
  error: "Mục này không còn trong trình duyệt. Tải lại trang để xem bản mới.",
} as const;

function attempt<T>(work: () => ActionResult<T>): Promise<ActionResult<T>> {
  try {
    return Promise.resolve(work());
  } catch (error) {
    console.error("[library]", error);
    return Promise.resolve({
      ok: false,
      error:
        "Trình duyệt không cho lưu thêm. Có thể bộ nhớ đã đầy hoặc bạn đang ở chế độ riêng tư.",
    });
  }
}

const emptyContent = (): WorkbenchContent => ({
  tree: createTree(START_FEN),
  current: ROOT_ID,
  orientation: "white",
  variations: [],
});

type Repertoires = RepertoireFile["repertoires"];

const mapEntry = (
  repertoires: Repertoires,
  id: number,
  change: (
    entry: Repertoires[number]["entries"][number],
  ) => Repertoires[number]["entries"],
): Repertoires =>
  repertoires.map((repertoire) =>
    repertoire.entries.some((entry) => entry.id === id)
      ? {
          ...repertoire,
          entries: repertoire.entries.flatMap((entry) =>
            entry.id === id ? change(entry) : [entry],
          ),
        }
      : repertoire,
  );

export const library: Library = {
  createStudy: (title, content = emptyContent()) =>
    attempt(() => {
      const name = titleSchema.safeParse(title);
      const described = describeContent(content);
      if (!name.success || !studySchema.safeParse(described.payload).success) {
        return INVALID;
      }
      const id = crypto.randomUUID();
      writeStudyFile({
        id,
        title: name.data,
        description: "",
        version: new Date().toISOString(),
        ...described,
      });
      return { ok: true, data: id };
    }),

  describeStudy: (id, title, description) =>
    attempt(() => {
      const name = titleSchema.safeParse(title);
      const text = textSchema.safeParse(description);
      if (!name.success || !text.success) return INVALID;
      const file = readStudyFile(id);
      if (!file) return MISSING;
      writeStudyFile({ ...file, title: name.data, description: text.data });
      return { ok: true, data: null };
    }),

  deleteStudy: (id) =>
    attempt(() => {
      removeStudyFile(id);
      return { ok: true, data: null };
    }),

  saveStudy: async (id, version, content) => {
    const file = readStudyFile(id);
    if (!file || file.version !== version) return { status: "conflict" };
    const next = new Date(
      Math.max(Date.now(), Date.parse(version) + 1),
    ).toISOString();
    writeStudyFile({ ...file, ...describeContent(content), version: next });
    return { status: "saved", version: next };
  },

  createRepertoire: (name, side) =>
    attempt(() => {
      const title = titleSchema.safeParse(name);
      const color = sideSchema.safeParse(side);
      if (!title.success || !color.success) return INVALID;
      const file = readRepertoires();
      const id = crypto.randomUUID();
      writeRepertoires({
        ...file,
        repertoires: [
          ...file.repertoires,
          {
            id,
            name: title.data,
            side: color.data,
            description: "",
            entries: [],
          },
        ],
      });
      return { ok: true, data: id };
    }),

  deleteRepertoire: (id) =>
    attempt(() => {
      const file = readRepertoires();
      writeRepertoires({
        ...file,
        repertoires: file.repertoires.filter((item) => item.id !== id),
      });
      return { ok: true, data: null };
    }),

  addEntry: (payload) =>
    attempt(() => {
      const entry = entrySchema.safeParse(payload);
      if (!entry.success) return INVALID;
      const { repertoireId, groupName, kind, title, eco, sans, notes } =
        entry.data;
      const fen = finalFen(sans, entry.data.fen);
      if (!fen) return INVALID;
      const file = readRepertoires();
      if (!file.repertoires.some((item) => item.id === repertoireId)) {
        return MISSING;
      }
      const id = file.nextEntry;
      writeRepertoires({
        nextEntry: id + 1,
        repertoires: file.repertoires.map((item) =>
          item.id === repertoireId
            ? {
                ...item,
                entries: [
                  ...item.entries,
                  {
                    id,
                    kind,
                    title,
                    eco,
                    sans,
                    fen,
                    notes,
                    learned: false,
                    favorite: false,
                    keyPlies: [],
                    group: groupName || null,
                  },
                ],
              }
            : item,
        ),
      });
      return { ok: true, data: id };
    }),

  updateEntry: (id, patch) =>
    attempt(() => {
      const changes = entryPatchSchema.safeParse(patch);
      if (!changes.success) return INVALID;
      const { groupName, ...data } = changes.data;
      const file = readRepertoires();
      writeRepertoires({
        ...file,
        repertoires: mapEntry(file.repertoires, id, (entry) => [
          {
            ...entry,
            ...data,
            group: groupName === undefined ? entry.group : groupName || null,
          },
        ]),
      });
      return { ok: true, data: null };
    }),

  deleteEntry: (id) =>
    attempt(() => {
      const file = readRepertoires();
      writeRepertoires({
        ...file,
        repertoires: mapEntry(file.repertoires, id, () => []),
      });
      return { ok: true, data: null };
    }),

  repertoireOptions: async () =>
    readSnapshot().repertoires.map(({ id, name, side, entries }) => ({
      id,
      name,
      side,
      groups: [
        ...new Set(entries.flatMap(({ group }) => (group ? [group] : []))),
      ].sort(),
    })),

  positionRefs: async (fen) => {
    const key = positionKey(fen);
    const { studies, repertoires } = readSnapshot();
    return {
      studies: studies
        .filter(({ keys }) => keys.includes(key))
        .slice(0, REFS_LIMIT)
        .map(({ id, title }) => ({ id, title })),
      entries: repertoires
        .flatMap(({ id, name, entries }) =>
          entries
            .filter((entry) => positionKey(entry.fen) === key)
            .map((entry) => ({
              id: entry.id,
              title: entry.title,
              repertoire: { id, name },
            })),
        )
        .slice(0, REFS_LIMIT),
    };
  },
};
