"use server";

import { refresh } from "next/cache";
import { START_FEN } from "@/lib/chess/position";
import { db } from "../db";
import { studySchema, textSchema, titleSchema, type StudyPayload } from "../schemas";
import { createStudyRecord } from "../studies";
import { attempt, INVALID, type ActionResult } from "./result";

const EMPTY: StudyPayload = {
  startFen: START_FEN,
  orientation: "white",
  current: "0",
  nextId: 1,
  nodes: [
    {
      id: "0",
      parent: null,
      order: 0,
      uci: null,
      comment: "",
      glyph: null,
      arrows: [],
      squares: {},
    },
  ],
  variations: [],
};

export async function createStudy(
  title: string,
  payload?: StudyPayload,
): Promise<ActionResult<string>> {
  const name = titleSchema.safeParse(title);
  const content = studySchema.safeParse(payload ?? EMPTY);
  if (!name.success || !content.success) return INVALID;
  return attempt(() => createStudyRecord(name.data, content.data));
}

export async function describeStudy(
  id: string,
  title: string,
  description: string,
): Promise<ActionResult> {
  const name = titleSchema.safeParse(title);
  const text = textSchema.safeParse(description);
  if (typeof id !== "string" || !name.success || !text.success) return INVALID;
  const result = await attempt(async () => {
    await db().$executeRaw`
      UPDATE "Study" SET "title" = ${name.data}, "description" = ${text.data}
      WHERE "id" = ${id}`;
    return null;
  });
  refresh();
  return result;
}

export async function deleteStudy(id: string): Promise<ActionResult> {
  if (typeof id !== "string") return INVALID;
  const result = await attempt(async () => {
    await db().study.deleteMany({ where: { id } });
    return null;
  });
  refresh();
  return result;
}
