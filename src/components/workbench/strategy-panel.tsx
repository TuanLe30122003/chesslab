"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

export const StrategyPanel = dynamic(
  () =>
    import("@/components/guide/strategy-panel-content").then(
      (module) => module.StrategyPanelContent,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="space-y-2 p-3">
        <Skeleton className="h-5 w-1/2" />
        <Skeleton className="h-24 w-full" />
      </div>
    ),
  },
);
