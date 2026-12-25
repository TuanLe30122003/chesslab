"use client";

import { Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { MiniBoard } from "@/components/board/mini-board";
import { ConfirmButton } from "@/components/confirm-button";
import { RelativeTime } from "@/components/relative-time";
import { Input } from "@/components/ui/input";
import { forgetStudySession } from "@/lib/analysis/study-session";
import { foldText } from "@/lib/openings/book";
import { studyHref } from "@/lib/site";
import { library } from "@/library";
import type { StudySummary } from "@/server/studies";
import { StudyDetailsDialog } from "./study-details-dialog";

export function StudyList({ studies }: { studies: StudySummary[] }) {
  const [query, setQuery] = useState("");
  const wanted = foldText(query.trim());
  const shown = studies.filter(({ title, description }) =>
    foldText(`${title} ${description}`).includes(wanted),
  );

  const remove = async (id: string) => {
    const result = await library.deleteStudy(id);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    forgetStudySession(id);
    toast.success("Đã xóa nghiên cứu");
  };

  if (studies.length === 0) {
    return (
      <p className="max-w-prose text-sm text-muted-foreground">
        Chưa có nghiên cứu nào. Đặt tên ở ô phía trên để tạo, hoặc mở trang Phân
        tích rồi chọn Lưu thành nghiên cứu.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {studies.length > 5 && (
        <div className="relative max-w-sm">
          <Search
            className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Tìm nghiên cứu"
            aria-label="Tìm nghiên cứu"
            className="pl-8.5"
          />
        </div>
      )}
      <ul className="divide-y border-y" data-testid="study-list">
        {shown.map((study) => (
          <li key={study.id} className="flex items-center gap-4 py-3">
            <Link
              href={studyHref(study.id)}
              className="flex min-w-0 flex-1 items-center gap-4 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <MiniBoard
                fen={study.fen}
                orientation={study.orientation}
                label={`Thế cờ đang xem trong ${study.title}`}
                className="w-20 shrink-0"
              />
              <span className="min-w-0">
                <span className="block truncate font-semibold">
                  {study.title}
                </span>
                {study.description && (
                  <span className="line-clamp-1 text-sm text-foreground/80">
                    {study.description}
                  </span>
                )}
                <span className="mt-0.5 block text-[13px] text-muted-foreground">
                  {study.moves} nước, {study.variations} nhánh đã lưu,{" "}
                  {study.notes} ghi chú. Sửa{" "}
                  <RelativeTime iso={study.updatedAt} />
                </span>
              </span>
            </Link>
            <div className="flex shrink-0">
              <StudyDetailsDialog study={study} />
              <ConfirmButton
                aria-label={`Xóa ${study.title}`}
                title={`Xóa "${study.title}"?`}
                description={`Toàn bộ ${study.moves} nước đi, nhánh đã lưu và ghi chú trong nghiên cứu này sẽ mất vĩnh viễn.`}
                confirm="Xóa nghiên cứu"
                onConfirm={() => void remove(study.id)}
              >
                <Trash2 />
              </ConfirmButton>
            </div>
          </li>
        ))}
      </ul>
      {shown.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Không có nghiên cứu nào khớp.
        </p>
      )}
    </div>
  );
}
