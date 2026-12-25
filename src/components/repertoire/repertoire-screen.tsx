"use client";

import { Check, Search, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useOptimistic, useRef, useState, useTransition, type ReactNode } from "react";
import { toast } from "sonner";
import { MiniBoard } from "@/components/board/mini-board";
import { ConfirmButton } from "@/components/confirm-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatLine, type Side } from "@/lib/chess/position";
import { foldText } from "@/lib/openings/book";
import { cn } from "@/lib/utils";
import { library } from "@/library";
import type { RepertoireEntryView, RepertoireView } from "@/server/repertoires";
import type { EntryPatch } from "@/server/schemas";
import { EntryDetail } from "./entry-detail";
import { NewRepertoireDialog } from "./new-repertoire-dialog";

const SIDES: { side: Side; label: string }[] = [
  { side: "white", label: "Quân Trắng" },
  { side: "black", label: "Quân Đen" },
];

const FILTERS = [
  { value: "all", label: "Tất cả", test: () => true },
  {
    value: "favorite",
    label: "Yêu thích",
    test: (entry: RepertoireEntryView) => entry.favorite,
  },
  {
    value: "todo",
    label: "Chưa học",
    test: (entry: RepertoireEntryView) => !entry.learned,
  },
  {
    value: "position",
    label: "Thế cờ",
    test: (entry: RepertoireEntryView) => entry.kind === "POSITION",
  },
];

const NO_GROUP = "Chưa xếp nhóm";

const applyPatch = (
  repertoires: RepertoireView[],
  { id, patch }: { id: number; patch: EntryPatch },
) =>
  repertoires.map((repertoire) => ({
    ...repertoire,
    entries: repertoire.entries.map((entry) => {
      if (entry.id !== id) return entry;
      const { groupName, ...rest } = patch;
      return {
        ...entry,
        ...rest,
        group: groupName === undefined ? entry.group : groupName,
      };
    }),
  }));

function EntryRow({
  entry,
  side,
  selected,
  onSelect,
}: {
  entry: RepertoireEntryView;
  side: Side;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        aria-current={selected ? "true" : undefined}
        className={cn(
          "flex w-full items-center gap-3 rounded-md p-2 text-left outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
          selected && "bg-accent",
        )}
      >
        <MiniBoard
          fen={entry.fen}
          orientation={side}
          label={`Thế cờ của ${entry.title}`}
          className="w-14 shrink-0"
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">
            {entry.title}
          </span>
          <span className="line-clamp-2 text-xs text-muted-foreground">
            {entry.sans ? formatLine(entry.sans.split(" ")) : "Thế cờ riêng"}
          </span>
        </span>
        <span className="flex shrink-0 flex-col items-center gap-1.5">
          {entry.favorite && (
            <Star
              className="size-3.5 fill-inaccuracy text-inaccuracy"
              aria-label="Yêu thích"
            />
          )}
          {entry.learned && (
            <Check className="size-4 text-primary" aria-label="Đã học" />
          )}
        </span>
      </button>
    </li>
  );
}

export function RepertoireScreen({
  repertoires: saved,
  note,
}: {
  repertoires: RepertoireView[];
  note?: ReactNode;
}) {
  const wanted = useSearchParams().get("r");
  const [repertoires, patchLocal] = useOptimistic(saved, applyPatch);
  const [, startTransition] = useTransition();
  const [picked, setPicked] = useState<string | null>(null);
  const [entryId, setEntryId] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const detail = useRef<HTMLElement>(null);

  const active =
    repertoires.find(({ id }) => id === (picked ?? wanted)) ?? repertoires[0];
  const everywhere = query.trim() !== "";

  const shown = useMemo(() => {
    const words = foldText(query).split(/\s+/).filter(Boolean);
    const test = FILTERS.find(({ value }) => value === filter)?.test;
    const pool = everywhere ? repertoires : active ? [active] : [];
    return pool.flatMap((repertoire) =>
      repertoire.entries
        .filter((entry) => {
          const text = foldText(
            [
              entry.title,
              entry.eco,
              entry.sans,
              entry.notes,
              entry.group,
              repertoire.name,
            ].join(" "),
          );
          return test?.(entry) && words.every((word) => text.includes(word));
        })
        .map((entry) => ({ entry, repertoire })),
    );
  }, [active, everywhere, filter, query, repertoires]);

  const groups = useMemo(() => {
    const map = new Map<string, typeof shown>();
    for (const item of shown) {
      const name = everywhere
        ? item.repertoire.name
        : (item.entry.group ?? NO_GROUP);
      const list = map.get(name);
      if (list) list.push(item);
      else map.set(name, [item]);
    }
    return [...map.entries()].sort(([a], [b]) =>
      a === NO_GROUP ? 1 : b === NO_GROUP ? -1 : a.localeCompare(b, "vi"),
    );
  }, [everywhere, shown]);

  const selected =
    shown.find(({ entry }) => entry.id === entryId) ?? shown[0] ?? null;

  const select = (id: number) => {
    setEntryId(id);
    if (!window.matchMedia("(min-width: 768px)").matches) {
      requestAnimationFrame(() =>
        detail.current?.scrollIntoView({ behavior: "smooth" }),
      );
    }
  };

  const patch = (id: number, changes: EntryPatch) =>
    startTransition(async () => {
      patchLocal({ id, patch: changes });
      const result = await library.updateEntry(id, changes);
      if (!result.ok) toast.error(result.error);
    });

  const remove = async (repertoire: RepertoireView) => {
    const result = await library.deleteRepertoire(repertoire.id);
    if (result.ok) {
      setPicked(null);
      toast.success(`Đã xóa ${repertoire.name}`);
    } else toast.error(result.error);
  };

  return (
    <div className="grid md:grid-cols-2 lg:h-full lg:grid-cols-[15rem_minmax(0,1fr)_minmax(0,26rem)]">
      <aside className="space-y-5 bg-panel p-3 md:col-span-2 lg:col-span-1 lg:border-r">
        <h1 className="px-1 text-lg font-semibold">Repertoire của tôi</h1>
        {SIDES.map(({ side, label }) => {
          const list = repertoires.filter((item) => item.side === side);
          return (
            <section key={side}>
              <div className="flex items-center justify-between pl-1">
                <h2 className="text-sm font-medium text-muted-foreground">
                  {label}
                </h2>
                <NewRepertoireDialog
                  side={side}
                  onCreated={(id) => {
                    setPicked(id);
                    setQuery("");
                  }}
                />
              </div>
              {list.length === 0 && (
                <p className="px-1 text-[13px] text-muted-foreground">
                  Chưa có repertoire.
                </p>
              )}
              <ul>
                {list.map((item) => {
                  const learned = item.entries.filter(
                    (entry) => entry.learned,
                  ).length;
                  const current = item.id === active?.id && !everywhere;
                  return (
                    <li
                      key={item.id}
                      className={cn(
                        "flex items-center rounded-md hover:bg-accent",
                        current && "bg-accent",
                      )}
                    >
                      <button
                        type="button"
                        aria-current={current ? "true" : undefined}
                        onClick={() => {
                          setPicked(item.id);
                          setQuery("");
                        }}
                        className="min-w-0 flex-1 rounded-md px-2 py-1.5 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <span className="block truncate font-medium">
                          {item.name}
                        </span>
                        <span className="tabular text-xs text-muted-foreground">
                          Đã học {learned}/{item.entries.length}
                        </span>
                      </button>
                      <ConfirmButton
                        aria-label={`Xóa ${item.name}`}
                        title={`Xóa "${item.name}"?`}
                        description={`${item.entries.length} mục cùng ghi chú trong repertoire này sẽ mất vĩnh viễn.`}
                        confirm="Xóa repertoire"
                        onConfirm={() => void remove(item)}
                      >
                        <Trash2 className="text-muted-foreground" />
                      </ConfirmButton>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
        {note}
      </aside>

      <section className="flex min-w-0 flex-col gap-3 p-3 lg:min-h-0">
        <div className="relative">
          <Search
            className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Tìm trong mọi repertoire: tên, ECO, nước đi, ghi chú"
            aria-label="Tìm trong repertoire"
            className="h-9 pl-8.5"
          />
        </div>
        <div className="flex flex-wrap gap-1" role="group" aria-label="Lọc mục">
          {FILTERS.map(({ value, label }) => (
            <Button
              key={value}
              size="sm"
              variant={filter === value ? "secondary" : "ghost"}
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
            >
              {label}
            </Button>
          ))}
        </div>
        <div
          className="thin-scroll min-h-0 flex-1 space-y-4 overflow-y-auto"
          data-testid="entry-list"
        >
          {groups.map(([name, items]) => (
            <section key={name}>
              <h3 className="px-2 pb-1 text-[13px] font-medium text-muted-foreground">
                {name}
              </h3>
              <ul>
                {items.map(({ entry, repertoire }) => (
                  <EntryRow
                    key={entry.id}
                    entry={entry}
                    side={repertoire.side}
                    selected={entry.id === selected?.entry.id}
                    onSelect={() => select(entry.id)}
                  />
                ))}
              </ul>
            </section>
          ))}
          {shown.length === 0 && (
            <div className="space-y-3 px-2 py-6 text-sm text-muted-foreground">
              <p>
                {everywhere || filter !== "all"
                  ? "Không có mục nào khớp."
                  : "Chưa có biến thể nào. Tìm một khai cuộc rồi bấm Lưu để thêm vào đây."}
              </p>
              {!everywhere && filter === "all" && (
                <Button asChild size="sm">
                  <Link href="/openings">Tra cứu khai cuộc</Link>
                </Button>
              )}
            </div>
          )}
        </div>
      </section>

      <aside
        ref={detail}
        className="thin-scroll bg-panel lg:min-h-0 lg:overflow-y-auto lg:border-l"
      >
        {selected && (
          <EntryDetail
            key={selected.entry.id}
            entry={selected.entry}
            side={selected.repertoire.side}
            groups={[
              ...new Set(
                selected.repertoire.entries.flatMap(({ group }) =>
                  group ? [group] : [],
                ),
              ),
            ]}
            onPatch={patch}
            onDeleted={() => setEntryId(null)}
          />
        )}
      </aside>
    </div>
  );
}
