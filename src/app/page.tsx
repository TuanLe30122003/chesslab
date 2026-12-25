import Link from "next/link";
import { Suspense } from "react";
import { MiniBoard } from "@/components/board/mini-board";
import { QuickSearch } from "@/components/dashboard/quick-search";
import { ResumeAnalysis } from "@/components/dashboard/resume-analysis";
import { InstallSection } from "@/components/offline/install-section";
import { Skeleton } from "@/components/ui/skeleton";
import type { Side } from "@/lib/chess/position";
import { GUIDES } from "@/lib/openings/guides";
import { illustrate } from "@/lib/openings/illustration";
import { STATIC_SITE } from "@/lib/site";
import { OverviewView } from "@/library/views";

function GuideShelf({ side, title }: { side: Side; title: string }) {
  return (
    <section>
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {GUIDES.filter((guide) => guide.side === side).map((guide) => {
          const { fen, lastMove } = illustrate(guide.anchors[0]);
          return (
            <li key={guide.id}>
              <Link
                href={`/openings/${guide.id}`}
                className="group block rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <MiniBoard
                  fen={fen}
                  orientation={side}
                  lastMove={lastMove}
                  label={`Thế cờ khởi đầu của ${guide.viName}`}
                />
                <span className="mt-2 block text-sm leading-snug font-medium group-hover:underline">
                  {guide.viName}
                </span>
                <span className="text-xs text-muted-foreground">
                  {guide.name}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default function DashboardPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-8 sm:px-6 sm:py-10">
      <QuickSearch />
      <div className="grid gap-10 border-t pt-8 md:grid-cols-2 lg:grid-cols-3">
        <ResumeAnalysis />
        <Suspense
          fallback={
            <>
              <Skeleton className="h-40 w-full" />
              <Skeleton className="h-40 w-full" />
            </>
          }
        >
          <OverviewView />
        </Suspense>
      </div>
      {STATIC_SITE && <InstallSection />}
      <GuideShelf side="white" title="Khai cuộc cho Trắng" />
      <GuideShelf side="black" title="Phòng thủ cho Đen" />
    </div>
  );
}
