import Link from "next/link";
import { MiniBoard } from "@/components/board/mini-board";
import { RelativeTime } from "@/components/relative-time";
import { Progress } from "@/components/ui/progress";
import { studyHref } from "@/lib/site";
import type { RepertoireSummary } from "@/server/repertoires";
import type { StudySummary } from "@/server/studies";

export function LibraryOverview({
  studies,
  repertoires,
}: {
  studies: StudySummary[];
  repertoires: RepertoireSummary[];
}) {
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
                  href={studyHref(study.id)}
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
