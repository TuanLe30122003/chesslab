import "server-only";

export type ActionResult<T = null> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export const INVALID = {
  ok: false,
  error: "Dữ liệu không hợp lệ.",
} as const;

export async function attempt<T>(
  work: () => Promise<T>,
): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await work() };
  } catch (error) {
    console.error("[db]", error);
    return {
      ok: false,
      error: "Không lưu được. Kiểm tra cơ sở dữ liệu bằng npm run db:status.",
    };
  }
}
