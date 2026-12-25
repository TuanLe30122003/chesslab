import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { StudiesView } from "@/library/views";

export const metadata: Metadata = { title: "Nghiên cứu" };

export default function StudyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-tight">Nghiên cứu</h1>
      <p className="mt-2 mb-6 max-w-prose text-muted-foreground">
        Tự đi cho cả hai bên, thử nhiều biến thể, ghi chú từng nước. Mọi thay đổi
        được lưu tự động.
      </p>
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <StudiesView />
      </Suspense>
    </div>
  );
}
