import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { MiniBoard } from "@/components/board/mini-board";
import { QuickSearch } from "@/components/dashboard/quick-search";
import { ResumeAnalysis } from "@/components/dashboard/resume-analysis";
import { DatabaseNotice } from "@/components/database-notice";
import { RelativeTime } from "@/components/relative-time";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import type { Side } from "@/lib/chess/position";
import { GUIDES } from "@/lib/openings/guides";
import { illustrate } from "@/lib/openings/illustration";
import { repertoireSummaries } from "@/server/repertoires";
import { listStudies } from "@/server/studies";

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

async function Workspace() {
  await connection();
  const loaded = await Promise.all([
    listStudies(4),
    repertoireSummaries(),
  ]).catch((error: unknown) => {
    console.error("[db]", error);
    return null;
  });
  if (!loaded) return <DatabaseNotice what="Nghiên cứu và Repertoire" />;
  const [studies, repertoires] = loaded;

  return (
    <>
      <section>
        <h2 className="mb-3 text-lg font-semibold">Nghiên cứu gần đây</h2>
        {studies.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Chưa có nghiên cứu nào.{" "}
            <Link className="text-primary hover:underline" href="/study">
              Tạo nghiên cứu đầu tiên
            </Link>
          </p>
        ) : (
          <ul className="space-y-1">
            {studies.map((study) => (
              <li key={study.id}>
                <Link
                  href={`/study/${study.id}`}
                  className="flex items-center gap-3 rounded-md py-1.5 outline-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <MiniBoard
                    fen={study.fen}
                    orientation={study.orientation}
                    label={`Thế cờ trong ${study.title}`}
                    className="w-12 shrink-0"
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">
                      {study.title}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {study.moves} nước, sửa{" "}
                      <RelativeTime iso={study.updatedAt} />
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section>
        <h2 className="mb-3 text-lg font-semibold">Tiến độ repertoire</h2>
        {repertoires.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Chưa có repertoire nào.{" "}
            <Link className="text-primary hover:underline" href="/repertoire">
              Lập repertoire
            </Link>
          </p>
        ) : (
          <ul className="space-y-3">
            {repertoires.map(({ id, name, learned, total }) => (
              <li key={id}>
                <Link
                  href={`/repertoire?r=${id}`}
                  className="block rounded-md outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="mb-1.5 flex justify-between gap-3 text-sm">
                    <span className="truncate font-medium">{name}</span>
                    <span className="tabular shrink-0 text-muted-foreground">
                      Đã học {learned}/{total}
                    </span>
                  </span>
                  <Progress
                    value={total === 0 ? 0 : (learned / total) * 100}
                    aria-label={`Tiến độ ${name}`}
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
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
          <Workspace />
        </Suspense>
      </div>
      <GuideShelf side="white" title="Khai cuộc cho Trắng" />
      <GuideShelf side="black" title="Phòng thủ cho Đen" />
    </div>
  );
}
