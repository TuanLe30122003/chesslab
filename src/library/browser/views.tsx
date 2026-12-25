"use client";

import { HardDrive } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useMemo, useSyncExternalStore } from "react";
import { LibraryOverview } from "@/components/dashboard/library-overview";
import { RepertoireScreen } from "@/components/repertoire/repertoire-screen";
import { NewStudyForm } from "@/components/study/new-study-form";
import { StudyList } from "@/components/study/study-list";
import { StudyMissing } from "@/components/study/study-missing";
import { StudyScreen } from "@/components/study/study-screen";
import { Skeleton } from "@/components/ui/skeleton";
import type { StudySummary } from "@/server/studies";
import { readSnapshot, subscribe, type StudyFile } from "./store";

const RECENT_STUDIES = 4;

const useSnapshot = () =>
  useSyncExternalStore(subscribe, readSnapshot, () => null);

const summarize = (file: StudyFile): StudySummary => ({
  id: file.id,
  title: file.title,
  description: file.description,
  orientation: file.payload.orientation,
  updatedAt: file.version,
  fen: file.fen,
  moves: file.payload.nodes.length - 1,
  notes: file.notes,
  variations: file.payload.variations.length,
});

function StorageNote() {
  return (
    <p className="flex max-w-prose gap-2 text-[13px] text-muted-foreground">
      <HardDrive className="mt-0.5 size-4 shrink-0" aria-hidden />
      Trên bản web này, dữ liệu nằm trong trình duyệt bạn đang dùng: không đồng
      bộ sang máy khác và sẽ mất nếu bạn xóa dữ liệu duyệt web.
    </p>
  );
}

export function OverviewView() {
  const snapshot = useSnapshot();
  if (!snapshot) {
    return (
      <>
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
      </>
    );
  }
  return (
    <LibraryOverview
      studies={snapshot.studies.slice(0, RECENT_STUDIES).map(summarize)}
      repertoires={snapshot.repertoires.map(({ id, name, side, entries }) => ({
        id,
        name,
        side,
        total: entries.length,
        learned: entries.filter((entry) => entry.learned).length,
      }))}
    />
  );
}

export function StudiesView() {
  const snapshot = useSnapshot();
  if (!snapshot) return <Skeleton className="h-64 w-full" />;
  return (
    <div className="space-y-8">
      <div className="space-y-3">
        <NewStudyForm />
        <StorageNote />
      </div>
      <StudyList studies={snapshot.studies.map(summarize)} />
    </div>
  );
}

export function RepertoiresView() {
  const snapshot = useSnapshot();
  if (!snapshot) return <Skeleton className="m-3 h-[80dvh]" />;
  return (
    <RepertoireScreen
      repertoires={snapshot.repertoires}
      note={<StorageNote />}
    />
  );
}

export function StudyView() {
  const id = useSearchParams().get("id");
  const snapshot = useSnapshot();
  const file = useMemo(
    () => snapshot?.studies.find((study) => study.id === id),
    [id, snapshot],
  );
  if (!snapshot) return <Skeleton className="m-3 h-[80dvh]" />;
  if (!file) {
    return (
      <StudyMissing reason="Nghiên cứu này đã bị xóa, hoặc được tạo ở trình duyệt khác." />
    );
  }
  return <StudyScreen key={file.id} record={file} />;
}
