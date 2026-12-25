import { beforeEach, describe, expect, it, vi } from "vitest";
import { fromStudyPayload } from "@/lib/analysis/study";
import { START_FEN } from "@/lib/chess/position";
import { library } from "@/library/browser";
import { readSnapshot, readStudyFile } from "@/library/browser/store";

class MemoryStorage {
  getItem(key: string) {
    return Object.hasOwn(this, key)
      ? (this as unknown as Record<string, string>)[key]
      : null;
  }
  setItem(key: string, value: string) {
    (this as unknown as Record<string, string>)[key] = value;
  }
  removeItem(key: string) {
    delete (this as unknown as Record<string, string>)[key];
  }
}

const unwrap = <T>(result: { ok: true; data: T } | { ok: false; error: string }) => {
  if (!result.ok) throw new Error(result.error);
  return result.data;
};

const entry = (repertoireId: string) => ({
  repertoireId,
  groupName: "Caro-Kann",
  kind: "LINE" as const,
  title: "Advance",
  eco: "B12",
  sans: "e4 c6 d4 d5 e5",
  fen: START_FEN,
});

beforeEach(() => {
  vi.stubGlobal("localStorage", new MemoryStorage());
});

describe("browser library", () => {
  it("saves a study and refuses an outdated version", async () => {
    const id = unwrap(await library.createStudy("  Najdorf  "));
    const file = readStudyFile(id);
    if (!file) throw new Error("missing");
    expect(file.title).toBe("Najdorf");
    const content = fromStudyPayload(file.payload);

    const saved = await library.saveStudy(id, file.version, content);
    expect(saved.status).toBe("saved");
    expect(await library.saveStudy(id, file.version, content)).toEqual({
      status: "conflict",
    });
    unwrap(await library.deleteStudy(id));
    expect(readSnapshot().studies).toEqual([]);
  });

  it("keeps repertoire entries, groups and position links", async () => {
    const id = unwrap(await library.createRepertoire("Đen", "black"));
    const first = unwrap(await library.addEntry(entry(id)));
    const second = unwrap(await library.addEntry(entry(id)));
    expect(second).toBeGreaterThan(first);
    unwrap(await library.updateEntry(first, { learned: true, groupName: null }));

    const [stored] = readSnapshot().repertoires;
    expect(stored.entries[0]).toMatchObject({ learned: true, group: null });
    expect(stored.entries[1]).toMatchObject({
      learned: false,
      group: "Caro-Kann",
    });
    const refs = await library.positionRefs(
      stored.entries[0].fen,
      new AbortController().signal,
    );
    expect(refs?.entries).toHaveLength(2);
    unwrap(await library.deleteEntry(second));
    expect(readSnapshot().repertoires[0].entries).toHaveLength(1);
  });

  it("rejects invalid input and unknown repertoires", async () => {
    expect((await library.createStudy("   ")).ok).toBe(false);
    expect((await library.addEntry(entry("khong-co"))).ok).toBe(false);
    const id = unwrap(await library.createRepertoire("Đen", "black"));
    const illegal = { ...entry(id), sans: "e4 e4" };
    expect((await library.addEntry(illegal)).ok).toBe(false);
  });

  it("reports a full storage instead of losing the error", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(MemoryStorage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    const result = await library.createStudy("Đầy");
    expect(result.ok).toBe(false);
    vi.restoreAllMocks();
  });

  it("skips corrupted files", () => {
    localStorage.setItem("chesslab-study:x", "{");
    localStorage.setItem("chesslab-repertoires", "[]");
    expect(readSnapshot()).toEqual({ studies: [], repertoires: [] });
  });
});
