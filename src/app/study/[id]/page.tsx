import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { DatabaseNotice } from "@/components/database-notice";
import { StudyScreen } from "@/components/study/study-screen";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { readStudy } from "@/server/studies";

export const metadata: Metadata = { title: "Nghiên cứu" };

async function Study({ params }: Pick<PageProps<"/study/[id]">, "params">) {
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
    return (
      <div className="p-6">
        <h1 className="text-xl font-semibold">Không tìm thấy nghiên cứu</h1>
        <p className="mt-2 mb-4 text-sm text-muted-foreground">
          Có thể nghiên cứu này đã bị xóa.
        </p>
        <Button asChild>
          <Link href="/study">Về danh sách</Link>
        </Button>
      </div>
    );
  }
  return <StudyScreen key={study.id} record={study} />;
}

export default function StudyDetailPage({ params }: PageProps<"/study/[id]">) {
  return (
    <Suspense fallback={<Skeleton className="m-3 h-[80dvh]" />}>
      <Study params={params} />
    </Suspense>
  );
}
