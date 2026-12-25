import "server-only";
import { fromStudyPayload } from "@/lib/analysis/study";
import { isAnnotated } from "@/lib/analysis/tree";
import { positionKey, type Side } from "@/lib/chess/position";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "./db";
import { ensurePositions } from "./positions";
import { arrowsSchema, squaresSchema, type StudyPayload } from "./schemas";

const toDbSide = (side: Side) => (side === "white" ? "WHITE" : "BLACK");
const fromDbSide = (side: "WHITE" | "BLACK"): Side =>
  side === "WHITE" ? "white" : "black";

export interface StudySummary {
  id: string;
  title: string;
  description: string;
  orientation: Side;
  updatedAt: string;
  fen: string;
  moves: number;
  notes: number;
  variations: number;
}

export interface StudyRecord {
  id: string;
  title: string;
  description: string;
  version: string;
  payload: StudyPayload;
}

async function writeContent(
  tx: Prisma.TransactionClient,
  studyId: string,
  payload: StudyPayload,
) {
  const { tree, variations } = fromStudyPayload(payload);
  const nodes = Object.values(tree.nodes);
  const positions = await ensurePositions(
    tx,
    nodes.map((node) => positionKey(node.fen)),
  );

  await tx.studyNode.deleteMany({ where: { studyId } });
  await tx.studyNode.createMany({
    data: nodes.map((node) => ({
      studyId,
      key: node.id,
      parentKey: node.parent,
      order:
        node.parent === null
          ? 0
          : tree.nodes[node.parent].children.indexOf(node.id),
      uci: node.move?.uci ?? null,
      positionId: positions.get(positionKey(node.fen)) as number,
    })),
  });

  const annotated = nodes.filter(isAnnotated);
  if (annotated.length > 0) {
    const rows = await tx.studyNode.findMany({
      where: { studyId, key: { in: annotated.map((node) => node.id) } },
      select: { id: true, key: true },
    });
    const ids = new Map(rows.map((row) => [row.key, row.id]));
    await tx.moveAnnotation.createMany({
      data: annotated.map(({ id, comment, glyph, arrows, squares }) => ({
        nodeId: ids.get(id) as number,
        comment,
        glyph,
        arrows: arrows as unknown as Prisma.InputJsonValue,
        squares,
      })),
    });
  }

  await tx.studyVariation.deleteMany({ where: { studyId } });
  if (variations.length > 0) {
    await tx.studyVariation.createMany({
      data: variations.map(({ name, nodeId }) => ({
        studyId,
        name,
        nodeKey: nodeId,
      })),
    });
  }
}

const header = (payload: StudyPayload) => ({
  startFen: payload.startFen,
  orientation: toDbSide(payload.orientation),
  cursor: payload.current,
  nextKey: payload.nextId,
}) as const;

export const createStudyRecord = (title: string, payload: StudyPayload) =>
  db().$transaction(async (tx) => {
    const study = await tx.study.create({
      data: { title, ...header(payload) },
      select: { id: true },
    });
    await writeContent(tx, study.id, payload);
    return study.id;
  });

export const saveStudyRecord = (
  id: string,
  version: string,
  payload: StudyPayload,
): Promise<{ status: "saved"; version: string } | { status: "conflict" | "missing" }> =>
  db().$transaction(async (tx) => {
    const now = new Date(Math.max(Date.now(), Date.parse(version) + 1));
    const { count } = await tx.study.updateMany({
      where: { id, updatedAt: new Date(version) },
      data: { ...header(payload), updatedAt: now },
    });
    if (count === 0) {
      const exists = await tx.study.count({ where: { id } });
      return { status: exists ? "conflict" : "missing" };
    }
    await writeContent(tx, id, payload);
    return { status: "saved", version: now.toISOString() };
  });

export async function readStudy(id: string): Promise<StudyRecord | null> {
  const study = await db().study.findUnique({
    where: { id },
    include: {
      nodes: { include: { annotation: true }, orderBy: { order: "asc" } },
      variations: { orderBy: { id: "asc" } },
    },
  });
  if (!study) return null;
  return {
    id: study.id,
    title: study.title,
    description: study.description,
    version: study.updatedAt.toISOString(),
    payload: {
      startFen: study.startFen,
      orientation: fromDbSide(study.orientation),
      current: study.cursor,
      nextId: study.nextKey,
      nodes: study.nodes.map(({ key, parentKey, order, uci, annotation }) => ({
        id: key,
        parent: parentKey,
        order,
        uci,
        comment: annotation?.comment ?? "",
        glyph: (annotation?.glyph ??
          null) as StudyPayload["nodes"][number]["glyph"],
        arrows: arrowsSchema.catch([]).parse(annotation?.arrows ?? []),
        squares: squaresSchema.catch({}).parse(annotation?.squares ?? {}),
      })),
      variations: study.variations.map(({ name, nodeKey }) => ({
        name,
        nodeId: nodeKey,
      })),
    },
  };
}

export async function listStudies(limit?: number): Promise<StudySummary[]> {
  const studies = await db().study.findMany({
    orderBy: { updatedAt: "desc" },
    take: limit,
    include: {
      nodes: {
        select: {
          key: true,
          position: { select: { key: true } },
          annotation: { select: { comment: true } },
        },
      },
      variations: { select: { id: true } },
    },
  });
  return studies.map((study) => {
    const cursor = study.nodes.find(({ key }) => key === study.cursor);
    return {
      id: study.id,
      title: study.title,
      description: study.description,
      orientation: fromDbSide(study.orientation),
      updatedAt: study.updatedAt.toISOString(),
      fen: cursor?.position.key ?? study.startFen,
      moves: Math.max(0, study.nodes.length - 1),
      notes: study.nodes.filter(({ annotation }) => annotation?.comment).length,
      variations: study.variations.length,
    };
  });
}
