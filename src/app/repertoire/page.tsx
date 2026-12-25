import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { RepertoiresView } from "@/library/views";

export const metadata: Metadata = { title: "Repertoire" };

export default function RepertoirePage() {
  return (
    <Suspense fallback={<Skeleton className="m-3 h-[80dvh]" />}>
      <RepertoiresView />
    </Suspense>
  );
}
