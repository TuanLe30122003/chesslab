import type { Metadata } from "next";
import { Suspense } from "react";
import { AnalysisScreen } from "@/components/workbench/analysis-screen";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Phân tích" };

export default function AnalysisPage() {
  return (
    <Suspense fallback={<Skeleton className="m-3 h-[80dvh]" />}>
      <AnalysisScreen />
    </Suspense>
  );
}
