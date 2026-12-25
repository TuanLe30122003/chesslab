"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useStore } from "zustand";
import { SaveEntryDialog } from "@/components/repertoire/save-entry-dialog";
import { Button } from "@/components/ui/button";
import { ExportMenu } from "@/components/workbench/export-menu";
import { ImportDialog } from "@/components/workbench/import-dialog";
import { Workbench } from "@/components/workbench/workbench";
import { WorkbenchActions } from "@/components/workbench/workbench-actions";
import {
  studySession,
  type SaveStatus,
  type StudySession,
} from "@/lib/analysis/study-session";
import { STATIC_SITE } from "@/lib/site";
import { cn } from "@/lib/utils";
import type { StudyRecord } from "@/server/studies";
import { SavedBranches } from "./saved-branches";
import { StudyDetailsDialog } from "./study-details-dialog";

const STATUS_TEXT: Record<SaveStatus, string> = {
  saved: "Đã lưu",
  dirty: "Chưa lưu",
  saving: "Đang lưu",
  offline: STATIC_SITE
    ? "Trình duyệt không cho lưu, đang thử lại"
    : "Mất kết nối cơ sở dữ liệu, đang thử lại",
  conflict: "Nghiên cứu đã đổi ở nơi khác",
};

const TABS = [
  { value: "branches", label: "Nhánh", content: <SavedBranches /> },
];

function SaveIndicator({ session }: { session: StudySession }) {
  const status = useStore(session.status, (state) => state.status);
  return (
    <span
      role="status"
      className={cn(
        "text-xs text-muted-foreground",
        (status === "offline" || status === "conflict") && "text-destructive",
      )}
    >
      {STATUS_TEXT[status]}
      {status === "conflict" && (
        <Button
          variant="link"
          size="sm"
          onClick={() => window.location.reload()}
        >
          Tải bản mới
        </Button>
      )}
    </span>
  );
}

export function StudyScreen({ record }: { record: StudyRecord }) {
  const [session] = useState(() => studySession(record));
  useEffect(() => session.start(), [session]);

  return (
    <Workbench
      store={session.store}
      extraTabs={TABS}
      header={
        <>
          <Button
            asChild
            variant="ghost"
            size="icon-sm"
            className="pointer-coarse:-ml-2 pointer-coarse:size-11"
          >
            <Link href="/study" aria-label="Về danh sách nghiên cứu">
              <ChevronLeft />
            </Link>
          </Button>
          <h1 className="min-w-0 truncate text-sm font-semibold sm:text-base">
            {record.title}
          </h1>
          <StudyDetailsDialog study={record} />
          <span className="flex-1">
            <SaveIndicator session={session} />
          </span>
        </>
      }
      actions={
        <WorkbenchActions title={record.title} study>
          <SaveEntryDialog />
          <ImportDialog />
          <ExportMenu title={record.title} />
        </WorkbenchActions>
      }
    />
  );
}
