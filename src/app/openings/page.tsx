import type { Metadata } from "next";
import { Suspense } from "react";
import { ExplorerScreen } from "@/components/openings/explorer-screen";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Khai cuộc" };

export default function OpeningsPage() {
  return (
    <Suspense fallback={<Skeleton className="m-3 h-[80dvh]" />}>
      <ExplorerScreen />
    </Suspense>
  );
}
