import { db } from "@/server/db";
import { badRequest, readJson, unavailable } from "@/server/http";
import { ensurePositions } from "@/server/positions";
import { saveAnalysesSchema } from "@/server/schemas";

export async function POST(request: Request) {
  const body = await readJson(request, saveAnalysesSchema);
  if (!body) return badRequest();
  try {
    const client = db();
    const ids = await ensurePositions(
      client,
      body.analyses.map((item) => item.key),
    );
    const known = await client.engineAnalysis.findMany({
      where: { positionId: { in: [...ids.values()] } },
      select: { positionId: true, engine: true, multipv: true, depth: true },
    });
    const depths = new Map(
      known.map((row) => [
        `${row.positionId}|${row.engine}|${row.multipv}`,
        row.depth,
      ]),
    );
    const writes = body.analyses.flatMap(({ key, engine, multipv, ...data }) => {
      const positionId = ids.get(key);
      if (positionId === undefined) return [];
      const depth = depths.get(`${positionId}|${engine}|${multipv}`);
      if (depth !== undefined && depth >= data.depth) return [];
      return [
        client.engineAnalysis.upsert({
          where: {
            positionId_engine_multipv: { positionId, engine, multipv },
          },
          create: { positionId, engine, multipv, ...data },
          update: data,
        }),
      ];
    });
    await client.$transaction(writes);
    return Response.json({ saved: writes.length });
  } catch (error) {
    return unavailable(error);
  }
}
