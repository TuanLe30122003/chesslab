"use client";

import { Microscope, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";
import { ConfirmButton } from "@/components/confirm-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { BoardPane } from "@/components/workbench/board-pane";
import { useWorkbench, WorkbenchProvider } from "@/components/workbench/context";
import { addLine, createTree, mainline } from "@/lib/analysis/tree";
import { createWorkbenchStore } from "@/lib/analysis/workbench-store";
import { lineFromSans } from "@/lib/chess/notation";
import type { Side } from "@/lib/chess/position";
import { cn } from "@/lib/utils";
import { deleteEntry } from "@/server/actions/repertoire";
import type { RepertoireEntryView } from "@/server/repertoires";
import type { EntryPatch } from "@/server/schemas";

export type PatchEntry = (id: number, patch: EntryPatch) => void;

function KeyMoves({
  entry,
  onPatch,
}: {
  entry: RepertoireEntryView;
  onPatch: PatchEntry;
}) {
  const goToPly = useWorkbench((state) => state.goToPly);
  const line = useWorkbench((state) => state.tree);
  const current = useWorkbench((state) => state.current);
  const moves = mainline(line).slice(1);
  const marked = new Set(entry.keyPlies);

  const toggle = (ply: number) =>
    onPatch(entry.id, {
      keyPlies: marked.has(ply)
        ? entry.keyPlies.filter((item) => item !== ply)
        : [...entry.keyPlies, ply].sort((a, b) => a - b),
    });

  return (
    <section>
      <h3 className="text-sm font-semibold">Nước đi cần nhớ</h3>
      <p className="mt-0.5 text-[13px] text-muted-foreground">
        Bấm ngôi sao để đánh dấu, bấm nước đi để xem trên bàn.
      </p>
      <ol className="mt-2 flex flex-wrap gap-1" data-testid="key-moves">
        {moves.map((node, index) => {
          const ply = index + 1;
          const key = marked.has(ply);
          return (
            <li
              key={node.id}
              className={cn(
                "flex items-center rounded-md border text-sm",
                key && "border-inaccuracy/60 bg-inaccuracy/10",
                node.id === current && "ring-2 ring-primary",
              )}
            >
              <button
                type="button"
                onClick={() => goToPly(ply)}
                className="rounded-l-md py-1 pr-1 pl-2 font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {index % 2 === 0 && (
                  <span className="mr-1 text-xs font-normal text-muted-foreground">
                    {index / 2 + 1}.
                  </span>
                )}
                {node.move?.san}
              </button>
              <button
                type="button"
                aria-pressed={key}
                aria-label={`Cần nhớ nước ${node.move?.san}`}
                onClick={() => toggle(ply)}
                className="rounded-r-md p-1.5 text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Star
                  className={cn(
                    "size-3.5",
                    key && "fill-inaccuracy text-inaccuracy",
                  )}
                  aria-hidden
                />
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function SavedText({
  value,
  onSave,
  multiline = false,
  ...props
}: {
  id: string;
  value: string;
  onSave: (text: string) => void;
  multiline?: boolean;
  placeholder?: string;
  maxLength: number;
  list?: string;
}) {
  const [text, setText] = useState(value);
  const latest = useRef({ text, value, onSave });

  useEffect(() => {
    latest.current = { text, value, onSave };
  });

  useEffect(() => {
    if (text === value) return;
    const timer = setTimeout(() => latest.current.onSave(text), 700);
    return () => clearTimeout(timer);
  }, [text, value]);

  useEffect(
    () => () => {
      const { text, value, onSave } = latest.current;
      if (text !== value) onSave(text);
    },
    [],
  );

  const shared = {
    ...props,
    value: text,
    onChange: (event: { target: { value: string } }) =>
      setText(event.target.value),
  };
  return multiline ? (
    <Textarea {...shared} className="min-h-28" />
  ) : (
    <Input {...shared} />
  );
}

export function EntryDetail({
  entry,
  side,
  groups,
  onPatch,
  onDeleted,
}: {
  entry: RepertoireEntryView;
  side: Side;
  groups: string[];
  onPatch: PatchEntry;
  onDeleted: () => void;
}) {
  const id = useId();
  const [store] = useState(() => {
    if (!entry.sans) {
      return createWorkbenchStore({
        tree: createTree(entry.fen),
        orientation: side,
      });
    }
    const line = addLine(createTree(), "0", lineFromSans(entry.sans));
    return createWorkbenchStore({
      tree: line.tree,
      current: line.id,
      orientation: side,
    });
  });
  const href = `/analysis?${new URLSearchParams(
    entry.sans ? { moves: entry.sans, side } : { fen: entry.fen, side },
  )}`;

  const remove = async () => {
    const result = await deleteEntry(entry.id);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Đã xóa khỏi repertoire");
    onDeleted();
  };

  return (
    <WorkbenchProvider store={store} engine={false}>
      <div className="space-y-5 p-4" data-testid="entry-detail">
        <div className="flex items-start gap-2">
          <h2 className="min-w-0 flex-1 text-lg leading-snug font-semibold">
            {entry.title}
          </h2>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-pressed={entry.favorite}
            aria-label="Yêu thích"
            onClick={() => onPatch(entry.id, { favorite: !entry.favorite })}
          >
            <Star
              className={cn(
                entry.favorite && "fill-inaccuracy text-inaccuracy",
              )}
            />
          </Button>
          <ConfirmButton
            aria-label="Xóa khỏi repertoire"
            title={`Xóa "${entry.title}"?`}
            description="Ghi chú và các nước đã đánh dấu của mục này sẽ mất vĩnh viễn."
            confirm="Xóa mục này"
            onConfirm={() => void remove()}
          >
            <Trash2 />
          </ConfirmButton>
        </div>
        <div className="mx-auto max-w-md">
          <BoardPane engine={false} fit={false} />
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Button asChild size="sm">
            <Link href={href} prefetch={false}>
              <Microscope aria-hidden /> Phân tích
            </Link>
          </Button>
          <span className="flex items-center gap-2">
            <Switch
              id={`${id}-learned`}
              checked={entry.learned}
              onCheckedChange={(learned) => onPatch(entry.id, { learned })}
            />
            <Label htmlFor={`${id}-learned`}>Đã học</Label>
          </span>
        </div>
        {entry.sans && <KeyMoves entry={entry} onPatch={onPatch} />}
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-notes`}>Ghi chú</Label>
          <SavedText
            id={`${id}-notes`}
            value={entry.notes}
            multiline
            maxLength={10_000}
            placeholder="Kế hoạch, bẫy cần tránh, ý tưởng riêng"
            onSave={(notes) => onPatch(entry.id, { notes })}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-group`}>Nhóm khai cuộc</Label>
          <SavedText
            id={`${id}-group`}
            value={entry.group ?? ""}
            maxLength={120}
            list={`${id}-groups`}
            placeholder="Chưa xếp nhóm"
            onSave={(group) =>
              onPatch(entry.id, { groupName: group.trim() || null })
            }
          />
          <datalist id={`${id}-groups`}>
            {groups.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </div>
      </div>
    </WorkbenchProvider>
  );
}
