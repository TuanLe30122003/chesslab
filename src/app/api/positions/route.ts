import { positionKey, validateFen } from "@/lib/chess/position";
import { db } from "@/server/db";
import { badRequest, unavailable } from "@/server/http";

export async function GET(request: Request) {
  const fen = validateFen(new URL(request.url).searchParams.get("fen") ?? "");
  if (!fen) return badRequest();
  try {
    const position = await db().position.findUnique({
      where: { key: positionKey(fen) },
      select: {
        nodes: {
          distinct: ["studyId"],
          select: { key: true, study: { select: { id: true, title: true } } },
          take: 10,
        },
        entries: {
          select: {
            id: true,
            title: true,
            repertoire: { select: { id: true, name: true } },
          },
          take: 10,
        },
      },
    });
    return Response.json({
      studies: position?.nodes.map(({ study }) => study) ?? [],
      entries: position?.entries ?? [],
    });
  } catch (error) {
    return unavailable(error);
  }
}
