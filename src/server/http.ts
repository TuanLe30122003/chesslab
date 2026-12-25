import "server-only";
import type { z } from "zod";

export async function readJson<T extends z.ZodType>(
  request: Request,
  schema: T,
): Promise<z.output<T> | null> {
  try {
    const parsed = schema.safeParse(await request.json());
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export const badRequest = () =>
  Response.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });

export const unavailable = (error: unknown) => {
  console.error("[db]", error);
  return Response.json(
    { error: "Không kết nối được cơ sở dữ liệu" },
    { status: 503 },
  );
};
