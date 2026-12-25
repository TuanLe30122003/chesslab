import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "./db";

type Client = Prisma.TransactionClient | ReturnType<typeof db>;

export async function ensurePositions(client: Client, keys: Iterable<string>) {
  const unique = [...new Set(keys)];
  await client.position.createMany({
    data: unique.map((key) => ({ key })),
    skipDuplicates: true,
  });
  const rows = await client.position.findMany({
    where: { key: { in: unique } },
    select: { id: true, key: true },
  });
  return new Map(rows.map((row) => [row.key, row.id]));
}
