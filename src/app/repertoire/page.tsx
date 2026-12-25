import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { DatabaseNotice } from "@/components/database-notice";
import { RepertoireScreen } from "@/components/repertoire/repertoire-screen";
import { Skeleton } from "@/components/ui/skeleton";
import { listRepertoires } from "@/server/repertoires";

export const metadata: Metadata = { title: "Repertoire" };

async function Repertoires() {
  await connection();
  const repertoires = await listRepertoires().catch((error: unknown) => {
    console.error("[db]", error);
    return null;
  });
  if (!repertoires) {
    return (
      <div className="p-6">
        <h1 className="mb-4 text-2xl font-semibold">Repertoire của tôi</h1>
        <DatabaseNotice what="Repertoire" />
      </div>
    );
  }
  return <RepertoireScreen repertoires={repertoires} />;
}

export default function RepertoirePage() {
  return (
    <Suspense fallback={<Skeleton className="m-3 h-[80dvh]" />}>
      <Repertoires />
    </Suspense>
  );
}
