import { db } from "@/server/db";
import { badRequest, readJson, unavailable } from "@/server/http";
import { lookupSchema } from "@/server/schemas";

export async function POST(request: Request) {
  const body = await readJson(request, lookupSchema);
  if (!body) return badRequest();
  try {
    const rows = await db().engineAnalysis.findMany({
      where: { engine: body.engine, position: { key: { in: body.keys } } },
      include: { position: { select: { key: true } } },
      orderBy: [{ depth: "asc" }, { multipv: "asc" }],
    });
    const best = new Map(
      rows.map((row) => [
        row.position.key,
        {
          key: row.position.key,
          depth: row.depth,
          multipv: row.multipv,
          best: row.best,
          lines: row.lines,
        },
      ]),
    );
    return Response.json({ analyses: [...best.values()] });
  } catch (error) {
    return unavailable(error);
  }
}
