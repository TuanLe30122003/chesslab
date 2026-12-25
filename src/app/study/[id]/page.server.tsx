import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { DatabaseNotice } from "@/components/database-notice";
import { StudyMissing } from "@/components/study/study-missing";
import { StudyScreen } from "@/components/study/study-screen";
import { Skeleton } from "@/components/ui/skeleton";
import { readStudy } from "@/server/studies";

export const metadata: Metadata = { title: "Nghiên cứu" };

interface StudyProps {
  params: Promise<{ id: string }>;
}

async function Study({ params }: StudyProps) {
  await connection();
  const { id } = await params;
  const study = await readStudy(id).catch((error: unknown) => {
    console.error("[db]", error);
    return "offline" as const;
  });
  if (study === "offline") {
    return (
      <div className="p-6">
        <DatabaseNotice what="Nghiên cứu" />
      </div>
    );
  }
  if (!study) {
    return <StudyMissing reason="Có thể nghiên cứu này đã bị xóa." />;
  }
  return <StudyScreen key={study.id} record={study} />;
}

export default function StudyDetailPage({ params }: StudyProps) {
  return (
    <Suspense fallback={<Skeleton className="m-3 h-[80dvh]" />}>
      <Study params={params} />
    </Suspense>
  );
}
