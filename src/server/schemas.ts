import { z } from "zod";
import { GLYPHS, MARK_COLORS } from "@/lib/analysis/tree";

const square = z.string().regex(/^[a-h][1-8]$/);
const uci = z.string().regex(/^[a-h][1-8][a-h][1-8][qrbn]?$/);
const positionKey = z.string().min(15).max(100);
const nodeKey = z.string().regex(/^\d{1,9}$/);

export const scoreSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("cp"), value: z.number().int() }),
  z.object({
    type: z.literal("mate"),
    value: z.number().int(),
    winner: z.enum(["white", "black"]).optional(),
  }),
]);

export const evalLinesSchema = z
  .array(
    z.object({
      score: scoreSchema,
      depth: z.number().int().min(0).max(255),
      pv: z.array(uci).max(40),
    }),
  )
  .min(1)
  .max(10);

const engineId = z.enum(["sf19-lite", "sf19-full"]);

export const lookupSchema = z.object({
  engine: engineId,
  keys: z.array(positionKey).min(1).max(100),
});

export const saveAnalysesSchema = z.object({
  analyses: z
    .array(
      z.object({
        engine: engineId,
        key: positionKey,
        depth: z.number().int().min(1).max(100),
        multipv: z.number().int().min(1).max(10),
        best: uci.nullable(),
        lines: evalLinesSchema,
      }),
    )
    .min(1)
    .max(100),
});

export const markColorSchema = z.enum(MARK_COLORS);
export const arrowsSchema = z
  .array(z.object({ from: square, to: square, color: markColorSchema }))
  .max(64);
export const squaresSchema = z.record(square, markColorSchema);
export const sideSchema = z.enum(["white", "black"]);

export const studySchema = z.object({
  startFen: z.string().min(15).max(120),
  orientation: sideSchema,
  current: nodeKey,
  nextId: z.number().int().min(1),
  nodes: z
    .array(
      z.object({
        id: nodeKey,
        parent: nodeKey.nullable(),
        order: z.number().int().min(0),
        uci: uci.nullable(),
        comment: z.string().max(10_000),
        glyph: z.enum(GLYPHS).nullable(),
        arrows: arrowsSchema,
        squares: squaresSchema,
      }),
    )
    .min(1)
    .max(5000),
  variations: z
    .array(z.object({ name: z.string().trim().min(1).max(120), nodeId: nodeKey }))
    .max(200),
});

export type StudyPayload = z.infer<typeof studySchema>;

export const titleSchema = z.string().trim().min(1).max(160);
export const textSchema = z.string().max(10_000);

export const entrySchema = z.object({
  repertoireId: z.string().min(1).max(40),
  groupName: z.string().trim().max(120).optional(),
  kind: z.enum(["LINE", "POSITION"]),
  title: titleSchema,
  eco: z
    .string()
    .regex(/^[A-E]\d{2}$/)
    .nullable(),
  sans: z.string().max(4000),
  fen: z.string().min(15).max(120),
  notes: textSchema.default(""),
});

export type EntryPayload = z.input<typeof entrySchema>;

export const entryPatchSchema = z
  .object({
    title: titleSchema,
    notes: textSchema,
    learned: z.boolean(),
    favorite: z.boolean(),
    keyPlies: z.array(z.number().int().min(1).max(600)).max(600),
    groupName: z.string().trim().max(120).nullable(),
  })
  .partial();

export type EntryPatch = z.infer<typeof entryPatchSchema>;
