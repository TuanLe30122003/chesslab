"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { lineFromSans } from "@/lib/chess/notation";
import { positionKey, validateFen } from "@/lib/chess/position";
import { db } from "../db";
import { ensurePositions } from "../positions";
import {
  entryPatchSchema,
  entrySchema,
  sideSchema,
  titleSchema,
  type EntryPatch,
  type EntryPayload,
} from "../schemas";
import { attempt, INVALID, type ActionResult } from "./result";

const idSchema = z.string().min(1).max(40);
const entryIdSchema = z.number().int().positive();

const groupIdFor = async (
  tx: Prisma.TransactionClient,
  repertoireId: string,
  name: string | null | undefined,
) => {
  if (!name) return null;
  const group = await tx.repertoireGroup.upsert({
    where: { repertoireId_name: { repertoireId, name } },
    create: { repertoireId, name },
    update: {},
  });
  return group.id;
};

const dropEmptyGroups = (tx: Prisma.TransactionClient, repertoireId: string) =>
  tx.repertoireGroup.deleteMany({
    where: { repertoireId, entries: { none: {} } },
  });

const checkedPosition = (sans: string, fen: string) => {
  if (!sans) return validateFen(fen);
  try {
    return lineFromSans(sans).at(-1)?.fen ?? null;
  } catch {
    return null;
  }
};

export async function createRepertoire(
  name: string,
  side: "white" | "black",
): Promise<ActionResult<string>> {
  const title = titleSchema.safeParse(name);
  const color = sideSchema.safeParse(side);
  if (!title.success || !color.success) return INVALID;
  const result = await attempt(async () => {
    const created = await db().repertoire.create({
      data: {
        name: title.data,
        side: color.data === "white" ? "WHITE" : "BLACK",
      },
      select: { id: true },
    });
    return created.id;
  });
  refresh();
  return result;
}

export async function renameRepertoire(
  id: string,
  name: string,
): Promise<ActionResult> {
  const key = idSchema.safeParse(id);
  const title = titleSchema.safeParse(name);
  if (!key.success || !title.success) return INVALID;
  const result = await attempt(async () => {
    await db().repertoire.update({
      where: { id: key.data },
      data: { name: title.data },
    });
    return null;
  });
  refresh();
  return result;
}

export async function deleteRepertoire(id: string): Promise<ActionResult> {
  const key = idSchema.safeParse(id);
  if (!key.success) return INVALID;
  const result = await attempt(async () => {
    await db().repertoire.deleteMany({ where: { id: key.data } });
    return null;
  });
  refresh();
  return result;
}

export async function addEntry(
  payload: EntryPayload,
): Promise<ActionResult<number>> {
  const entry = entrySchema.safeParse(payload);
  if (!entry.success) return INVALID;
  const { repertoireId, groupName, kind, title, eco, sans, notes } = entry.data;
  const fen = checkedPosition(sans, entry.data.fen);
  if (!fen) return INVALID;
  const result = await attempt(() =>
    db().$transaction(async (tx) => {
      const key = positionKey(fen);
      const positions = await ensurePositions(tx, [key]);
      const groupId = await groupIdFor(tx, repertoireId, groupName);
      const created = await tx.repertoireEntry.create({
        data: {
          repertoireId,
          groupId,
          positionId: positions.get(key) as number,
          kind,
          title,
          eco,
          sans,
          fen,
          notes,
          keyPlies: [],
        },
        select: { id: true },
      });
      return created.id;
    }),
  );
  refresh();
  return result;
}

export async function updateEntry(
  id: number,
  patch: EntryPatch,
): Promise<ActionResult> {
  const key = entryIdSchema.safeParse(id);
  const changes = entryPatchSchema.safeParse(patch);
  if (!key.success || !changes.success) return INVALID;
  const { groupName, ...data } = changes.data;
  const result = await attempt(async () => {
    await db().$transaction(async (tx) => {
      const { repertoireId } = await tx.repertoireEntry.findUniqueOrThrow({
        where: { id: key.data },
        select: { repertoireId: true },
      });
      const groupId =
        groupName === undefined
          ? undefined
          : await groupIdFor(tx, repertoireId, groupName);
      await tx.repertoireEntry.update({
        where: { id: key.data },
        data: { ...data, groupId },
      });
      if (groupName !== undefined) await dropEmptyGroups(tx, repertoireId);
    });
    return null;
  });
  refresh();
  return result;
}

export async function deleteEntry(id: number): Promise<ActionResult> {
  const key = entryIdSchema.safeParse(id);
  if (!key.success) return INVALID;
  const result = await attempt(async () => {
    await db().$transaction(async (tx) => {
      const { repertoireId } = await tx.repertoireEntry.delete({
        where: { id: key.data },
        select: { repertoireId: true },
      });
      await dropEmptyGroups(tx, repertoireId);
    });
    return null;
  });
  refresh();
  return result;
}
