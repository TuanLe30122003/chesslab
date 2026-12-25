"use client";

import {
  BookmarkPlus,
  Copy,
  Ellipsis,
  FlaskConical,
  Import,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { SaveEntryDialog } from "@/components/repertoire/save-entry-dialog";
import { SaveAsStudy } from "@/components/study/save-as-study";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useCompactHeader } from "@/hooks/use-wide-layout";
import { useExportActions } from "./export-menu";
import { ImportDialog } from "./import-dialog";

type Opened = "import" | "entry" | "study" | null;

function CompactActions({ title, study }: { title?: string; study: boolean }) {
  const [opened, setOpened] = useState<Opened>(null);
  const exports = useExportActions(title);
  const control = (name: Opened) => ({
    open: opened === name,
    onOpenChange: (open: boolean) => setOpened(open ? name : null),
  });

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="size-11" aria-label="Thao tác khác">
            <Ellipsis />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-60 [&_[role=menuitem]]:min-h-11 [&_[role=menuitem]]:gap-3 [&_[role=menuitem]]:px-3"
        >
          <DropdownMenuItem onSelect={() => setOpened("import")}>
            <Import aria-hidden /> Nhập FEN hoặc PGN
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setOpened("entry")}>
            <BookmarkPlus aria-hidden /> Lưu vào repertoire
          </DropdownMenuItem>
          {!study && (
            <DropdownMenuItem onSelect={() => setOpened("study")}>
              <FlaskConical aria-hidden /> Lưu thành nghiên cứu
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          {exports.map(({ label, run }) => (
            <DropdownMenuItem key={label} onSelect={run}>
              <Copy aria-hidden /> {label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <ImportDialog {...control("import")} />
      <SaveEntryDialog {...control("entry")} />
      {!study && <SaveAsStudy {...control("study")} />}
    </>
  );
}

export function WorkbenchActions({
  title,
  study = false,
  children,
}: {
  title?: string;
  study?: boolean;
  children: ReactNode;
}) {
  const compact = useCompactHeader();
  return compact ? <CompactActions title={title} study={study} /> : children;
}
