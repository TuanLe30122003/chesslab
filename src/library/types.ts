import type { WorkbenchContent } from "@/lib/analysis/workbench-store";
import type { Side } from "@/lib/chess/position";
import type { ActionResult } from "@/server/actions/result";
import type { RepertoireOption } from "@/server/repertoires";
import type { EntryPatch, EntryPayload } from "@/server/schemas";

export interface PositionRefs {
  studies: { id: string; title: string }[];
  entries: {
    id: number;
    title: string;
    repertoire: { id: string; name: string };
  }[];
}

export type StudySave =
  | { status: "saved"; version: string }
  | { status: "conflict" };

export interface Library {
  createStudy: (
    title: string,
    content?: WorkbenchContent,
  ) => Promise<ActionResult<string>>;
  describeStudy: (
    id: string,
    title: string,
    description: string,
  ) => Promise<ActionResult>;
  deleteStudy: (id: string) => Promise<ActionResult>;
  saveStudy: (
    id: string,
    version: string,
    content: WorkbenchContent,
  ) => Promise<StudySave>;
  createRepertoire: (name: string, side: Side) => Promise<ActionResult<string>>;
  deleteRepertoire: (id: string) => Promise<ActionResult>;
  addEntry: (payload: EntryPayload) => Promise<ActionResult<number>>;
  updateEntry: (id: number, patch: EntryPatch) => Promise<ActionResult>;
  deleteEntry: (id: number) => Promise<ActionResult>;
  repertoireOptions: () => Promise<RepertoireOption[]>;
  positionRefs: (
    fen: string,
    signal: AbortSignal,
  ) => Promise<PositionRefs | null>;
}
