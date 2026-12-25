import "server-only";
import type { Side } from "@/lib/chess/position";
import { db } from "./db";

export interface RepertoireEntryView {
  id: number;
  kind: "LINE" | "POSITION";
  title: string;
  eco: string | null;
  sans: string;
  fen: string;
  notes: string;
  learned: boolean;
  favorite: boolean;
  keyPlies: number[];
  group: string | null;
}

export interface RepertoireView {
  id: string;
  name: string;
  side: Side;
  description: string;
  entries: RepertoireEntryView[];
}

export interface RepertoireSummary {
  id: string;
  name: string;
  side: Side;
  total: number;
  learned: number;
}

export async function listRepertoires(): Promise<RepertoireView[]> {
  const rows = await db().repertoire.findMany({
    orderBy: [{ side: "asc" }, { createdAt: "asc" }],
    include: {
      entries: {
        orderBy: { id: "asc" },
        include: { group: { select: { name: true } } },
      },
    },
  });
  return rows.map(({ id, name, side, description, entries }) => ({
    id,
    name,
    side: side === "WHITE" ? "white" : "black",
    description,
    entries: entries.map(({ group, ...entry }) => ({
      id: entry.id,
      kind: entry.kind,
      title: entry.title,
      eco: entry.eco,
      sans: entry.sans,
      fen: entry.fen,
      notes: entry.notes,
      learned: entry.learned,
      favorite: entry.favorite,
      keyPlies: entry.keyPlies,
      group: group?.name ?? null,
    })),
  }));
}

export interface RepertoireOption {
  id: string;
  name: string;
  side: Side;
  groups: string[];
}

export async function repertoireOptions(): Promise<RepertoireOption[]> {
  const rows = await db().repertoire.findMany({
    orderBy: [{ side: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      name: true,
      side: true,
      groups: { select: { name: true }, orderBy: { name: "asc" } },
    },
  });
  return rows.map(({ id, name, side, groups }) => ({
    id,
    name,
    side: side === "WHITE" ? "white" : "black",
    groups: groups.map((group) => group.name),
  }));
}

export async function repertoireSummaries(): Promise<RepertoireSummary[]> {
  const rows = await listRepertoires();
  return rows.map(({ id, name, side, entries }) => ({
    id,
    name,
    side,
    total: entries.length,
    learned: entries.filter((entry) => entry.learned).length,
  }));
}
