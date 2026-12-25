import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { StudyView } from "@/library/browser/views";

export const metadata: Metadata = { title: "Nghiên cứu" };

export default function StudyOpenPage() {
  return (
    <Suspense fallback={<Skeleton className="m-3 h-[80dvh]" />}>
      <StudyView />
    </Suspense>
  );
}
