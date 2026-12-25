"use client";

import { Chess } from "chess.js";
import { ArrowUpRight, ChartNoAxesColumn } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { useBook } from "@/hooks/use-book";
import { moveNumberLabel, type PromotionPiece } from "@/lib/chess/position";
import { slugify } from "@/lib/openings/slug";
import { nameWithin } from "@/lib/openings/book";
import type { Continuation, Opening } from "@/lib/openings/types";
import { usePathFens, useWorkbench } from "./context";

interface PositionRefs {
  studies: { id: string; title: string }[];
  entries: {
    id: number;
    title: string;
    repertoire: { id: string; name: string };
  }[];
}

export function ContinuationList({
  fen,
  items,
  parent,
  onPick,
}: {
  fen: string;
  items: Continuation[];
  parent?: Opening;
  onPick: (san: string) => void;
}) {
  const most = items[0]?.count ?? 1;
  return (
    <ul className="text-[13px]">
      {items.map(({ san, count, opening }) => (
        <li key={san}>
          <button
            type="button"
            onClick={() => onPick(san)}
            className="grid w-full grid-cols-[4.5rem_1fr_auto] items-center gap-2 px-3 py-1.5 text-left outline-none hover:bg-accent focus-visible:bg-accent"
          >
            <span className="font-semibold">
              <span className="mr-1 font-normal text-muted-foreground">
                {moveNumberLabel(fen, true)}
              </span>
              {san}
            </span>
            <span className="truncate text-muted-foreground">
              {nameWithin(opening, parent)}
            </span>
            <span className="tabular flex items-center gap-2 text-xs text-muted-foreground">
              <span
                aria-hidden
                className="flex h-1.5 w-14 justify-end overflow-hidden rounded-full bg-muted"
              >
                <span
                  className="h-full rounded-full bg-book"
                  style={{ width: `${Math.max(6, (count / most) * 100)}%` }}
                />
              </span>
              <span className="w-7 text-right">{count}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function StatsNotice() {
  return (
    <div className="flex gap-2.5 px-3 py-3 text-xs text-muted-foreground">
      <ChartNoAxesColumn className="mt-0.5 size-4 shrink-0" aria-hidden />
      <p>
        <span className="font-medium text-foreground">
          Thống kê ván đấu chưa khả dụng.
        </span>{" "}
        Bộ dữ liệu hiện tại chỉ có tên và nước đi, không có số ván hay tỷ lệ
        thắng, hòa, thua. Con số bên cạnh mỗi nước là số biến thể có tên đi qua
        nước đó.
      </p>
    </div>
  );
}

function SavedPlaces({ fen }: { fen: string }) {
  const [state, setState] = useState<{ fen: string; refs: PositionRefs } | null>(
    null,
  );

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/positions?fen=${encodeURIComponent(fen)}`, {
        signal: controller.signal,
      })
        .then((response) => (response.ok ? response.json() : null))
        .then((refs: PositionRefs | null) => {
          if (refs) setState({ fen, refs });
        })
        .catch(() => undefined);
    }, 400);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [fen]);

  const refs = state?.fen === fen ? state.refs : null;
  if (!refs || refs.studies.length + refs.entries.length === 0) return null;

  return (
    <div className="border-t px-3 py-3 text-[13px]">
      <p className="mb-1 text-muted-foreground">Bạn đã lưu thế cờ này ở</p>
      <ul className="space-y-0.5">
        {refs.studies.map(({ id, title }) => (
          <li key={id}>
            <Link className="hover:underline" href={`/study/${id}`}>
              {title}
            </Link>
          </li>
        ))}
        {refs.entries.map(({ id, title, repertoire }) => (
          <li key={id}>
            <Link
              className="hover:underline"
              href={`/repertoire?r=${repertoire.id}`}
            >
              {repertoire.name}: {title}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function useCurrentOpening() {
  const { book } = useBook();
  const fens = usePathFens();
  return useMemo(() => book?.deepestOpening(fens) ?? null, [book, fens]);
}

export function BookPanel() {
  const { book, failed } = useBook();
  const fens = usePathFens();
  const fen = fens[fens.length - 1];
  const play = useWorkbench((state) => state.play);
  const found = useCurrentOpening();
  const continuations = useMemo(
    () => book?.continuations(fen) ?? [],
    [book, fen],
  );

  if (failed) {
    return (
      <p className="p-4 text-sm text-muted-foreground">
        Không tải được dữ liệu khai cuộc. Tải lại trang để thử lại.
      </p>
    );
  }
  if (!book) {
    return (
      <div className="space-y-2 p-3">
        <Skeleton className="h-5 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-28 w-full" />
      </div>
    );
  }

  const outOfBook = !book.isBookPosition(fen);

  return (
    <div data-testid="book-panel">
      <div className="px-3 py-3">
        {found ? (
          <>
            <p className="flex items-baseline gap-2">
              <span className="font-mono text-xs text-book">
                {found.opening.eco}
              </span>
              <span className="font-semibold">{found.opening.name}</span>
            </p>
            <Link
              href={`/openings/${slugify(found.opening.family)}`}
              className="mt-1 inline-flex items-center gap-1 text-[13px] text-primary hover:underline"
            >
              Xem chi tiết {found.opening.family}
              <ArrowUpRight className="size-3.5" aria-hidden />
            </Link>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Chọn một nước đầu tiên, hoặc đi trên bàn cờ.
          </p>
        )}
        {outOfBook && (
          <p className="mt-2 text-[13px] text-muted-foreground">
            Thế cờ này đã ra ngoài bộ dữ liệu khai cuộc.
          </p>
        )}
      </div>
      {continuations.length > 0 && (
        <div className="border-t pt-2 pb-1">
          <p className="flex justify-between px-3 pb-1 text-xs text-muted-foreground">
            <span>Nước tiếp theo trong sách</span>
            <span>Số biến thể</span>
          </p>
          <ContinuationList
            fen={fen}
            items={continuations}
            parent={found?.opening}
            onPick={(san) => {
              const move = new Chess(fen).move(san);
              play(move.from, move.to, move.promotion as PromotionPiece);
            }}
          />
        </div>
      )}
      <div className="border-t">
        <StatsNotice />
      </div>
      <SavedPlaces fen={fen} />
    </div>
  );
}
