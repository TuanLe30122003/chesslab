import { z } from "zod";
import { badRequest, readJson, unavailable } from "@/server/http";
import { studySchema } from "@/server/schemas";
import { saveStudyRecord } from "@/server/studies";

const bodySchema = z.object({
  version: z.iso.datetime(),
  content: studySchema,
});

export async function PUT(
  request: Request,
  { params }: RouteContext<"/api/studies/[id]">,
) {
  const { id } = await params;
  const body = await readJson(request, bodySchema);
  if (!body) return badRequest();
  try {
    const result = await saveStudyRecord(id, body.version, body.content);
    if (result.status === "saved") {
      return Response.json({ version: result.version });
    }
    return Response.json(
      { error: result.status },
      { status: result.status === "conflict" ? 409 : 404 },
    );
  } catch (error) {
    return unavailable(error);
  }
}
