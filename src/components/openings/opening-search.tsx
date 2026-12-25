"use client";

import { Search, X } from "lucide-react";
import { useMemo, useState, type RefObject } from "react";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { useBook } from "@/hooks/use-book";
import { parseInput, type ParsedInput } from "@/lib/chess/input";
import { moveNumberLabel } from "@/lib/chess/position";
import {
  searchOpenings,
  showParsed,
  VOLUMES,
  type OpeningFilters,
} from "@/lib/openings/explorer";
import { cn } from "@/lib/utils";
import { OpeningResults } from "./opening-results";
import { OpeningTree } from "./opening-tree";

type Mode = "tree" | "list";

const SIDES = [
  { value: "white", label: "Trắng" },
  { value: "black", label: "Đen" },
] as const;

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "relative h-7 min-w-7 rounded-md border transition-[scale] active:scale-95 px-2 text-xs text-muted-foreground outline-none after:absolute after:inset-x-0 pointer-coarse:h-9 pointer-coarse:min-w-10 pointer-coarse:px-3 pointer-coarse:text-[13px] pointer-coarse:after:-inset-y-1 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
        active && "border-primary bg-primary/15 font-medium text-foreground",
      )}
    >
      {children}
    </button>
  );
}

function InputHint({
  parsed,
  onComplete,
}: {
  parsed: ParsedInput;
  onComplete: (san: string) => void;
}) {
  if (parsed.kind === "invalid") {
    return (
      <p role="alert" className="text-xs text-destructive">
        {parsed.message}
      </p>
    );
  }
  if (parsed.kind !== "moves") return null;
  const { error, suggestions, fen } = parsed.line;
  if (error) {
    return (
      <p role="alert" className="text-xs text-destructive">
        Nước {moveNumberLabel(fen, true)} {error.token} không hợp lệ trong thế
        cờ này.
      </p>
    );
  }
  if (suggestions.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1" aria-label="Gợi ý nước đi">
      {suggestions.map((san) => (
        <button
          key={san}
          type="button"
          onClick={() => onComplete(san)}
          className="rounded bg-secondary px-2 py-0.5 text-xs font-medium pointer-coarse:min-h-10 pointer-coarse:min-w-11 pointer-coarse:px-3 pointer-coarse:text-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
        >
          {san}
        </button>
      ))}
    </div>
  );
}

export function useOpeningSearch(initialQuery: string) {
  const { book, failed } = useBook();
  const [query, setQuery] = useState(initialQuery);
  const [mode, setMode] = useState<Mode>("tree");
  const [filters, setFilters] = useState<OpeningFilters>({
    volume: null,
    side: null,
  });
  const parsed = useMemo(() => parseInput(query), [query]);
  const view: Mode = query.trim() ? "list" : mode;
  const results = useMemo(
    () =>
      book && view === "list" ? searchOpenings(book, parsed, filters) : [],
    [book, filters, parsed, view],
  );

  const search = (text: string) => {
    setQuery(text);
    showParsed(parseInput(text));
  };

  return {
    book,
    failed,
    query,
    setQuery,
    setMode,
    filters,
    setFilters,
    parsed,
    view,
    results,
    search,
  };
}

type OpeningSearch = ReturnType<typeof useOpeningSearch>;

export function SearchInput({
  finder,
  field,
  onFocus,
  onSubmit,
}: {
  finder: OpeningSearch;
  field?: RefObject<HTMLInputElement | null>;
  onFocus?: () => void;
  onSubmit?: () => void;
}) {
  const { query, setQuery, search } = finder;
  return (
    <div className="relative min-w-0 flex-1">
      <Search
        className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden
      />
      <Input
        ref={field}
        value={query}
        onChange={(event) => search(event.target.value)}
        onFocus={onFocus}
        onKeyDown={(event) => {
          if (event.key === "Enter") onSubmit?.();
        }}
        placeholder="e4 e5 Nf3, Sicilia, B90, FEN, PGN"
        aria-label="Tìm khai cuộc theo tên, mã ECO, nước đi, FEN hoặc PGN"
        autoComplete="off"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="search"
        className="h-10 px-8.5 pointer-coarse:h-10"
      />
      {query && (
        <button
          type="button"
          aria-label="Xóa tìm kiếm"
          onClick={() => setQuery("")}
          className="absolute top-1/2 right-1.5 grid size-7 -translate-y-1/2 place-items-center rounded text-muted-foreground outline-none after:absolute after:-inset-2 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          <X className="size-4" aria-hidden />
        </button>
      )}
    </div>
  );
}

export function SearchOptions({ finder }: { finder: OpeningSearch }) {
  const { query, parsed, view, filters, setFilters, setMode, search } = finder;
  return (
    <>
      <InputHint
        parsed={parsed}
        onComplete={(san) => {
          if (parsed.kind !== "moves") return;
          const sans = [...parsed.line.moves.map((move) => move.san), san];
          search(`${sans.join(" ")} `);
        }}
      />
      {!query.trim() && (
        <div className="flex gap-1" role="group" aria-label="Cách xem">
          <FilterChip active={view === "tree"} onClick={() => setMode("tree")}>
            Cây khai cuộc
          </FilterChip>
          <FilterChip active={view === "list"} onClick={() => setMode("list")}>
            Danh sách
          </FilterChip>
        </div>
      )}
      {view === "list" && (
        <div className="flex flex-wrap gap-1" role="group" aria-label="Bộ lọc">
          {VOLUMES.map((volume) => (
            <FilterChip
              key={volume}
              active={filters.volume === volume}
              onClick={() =>
                setFilters({
                  ...filters,
                  volume: filters.volume === volume ? null : volume,
                })
              }
            >
              {volume}
            </FilterChip>
          ))}
          <span className="w-1" />
          {SIDES.map(({ value, label }) => (
            <FilterChip
              key={value}
              active={filters.side === value}
              onClick={() =>
                setFilters({
                  ...filters,
                  side: filters.side === value ? null : value,
                })
              }
            >
              {label}
            </FilterChip>
          ))}
        </div>
      )}
    </>
  );
}

export function SearchResults({
  finder,
  onPick,
}: {
  finder: OpeningSearch;
  onPick?: () => void;
}) {
  const { book, failed, view, query, filters, results } = finder;
  if (failed) {
    return (
      <p className="text-sm text-muted-foreground">
        Không tải được dữ liệu khai cuộc. Tải lại trang để thử lại.
      </p>
    );
  }
  if (!book) {
    return (
      <div className="space-y-2">
        {Array.from({ length: 8 }, (_, index) => (
          <Skeleton key={index} className="h-7 w-full" />
        ))}
      </div>
    );
  }
  if (view === "tree") return <OpeningTree book={book} />;
  return (
    <OpeningResults
      key={`${query}${filters.volume}${filters.side}`}
      openings={results}
      onPick={onPick}
    />
  );
}
