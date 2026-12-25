import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { DatabaseNotice } from "@/components/database-notice";
import { NewStudyForm } from "@/components/study/new-study-form";
import { StudyList } from "@/components/study/study-list";
import { Skeleton } from "@/components/ui/skeleton";
import { listStudies } from "@/server/studies";

export const metadata: Metadata = { title: "Nghiên cứu" };

async function Studies() {
  await connection();
  const studies = await listStudies().catch((error: unknown) => {
    console.error("[db]", error);
    return null;
  });
  if (!studies) return <DatabaseNotice what="Nghiên cứu" />;
  return (
    <div className="space-y-8">
      <NewStudyForm />
      <StudyList studies={studies} />
    </div>
  );
}

export default function StudyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-tight">Nghiên cứu</h1>
      <p className="mt-2 mb-6 max-w-prose text-muted-foreground">
        Tự đi cho cả hai bên, thử nhiều biến thể, ghi chú từng nước. Mọi thay đổi
        được lưu tự động.
      </p>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <Studies />
      </Suspense>
    </div>
  );
}
