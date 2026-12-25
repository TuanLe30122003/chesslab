"use client";

import { Microscope, Search, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { SaveEntryDialog } from "@/components/repertoire/save-entry-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BoardPane } from "@/components/workbench/board-pane";
import { BookPanel } from "@/components/workbench/book-panel";
import { useWorkbench, WorkbenchProvider } from "@/components/workbench/context";
import { LineStrip } from "@/components/workbench/line-strip";
import { OpeningTitle } from "@/components/workbench/opening-title";
import { StrategyPanel } from "@/components/workbench/strategy-panel";
import { useBook } from "@/hooks/use-book";
import { pathTo } from "@/lib/analysis/tree";
import { parseInput, type ParsedInput } from "@/lib/chess/input";
import { moveNumberLabel, START_FEN } from "@/lib/chess/position";
import {
  explorerStore,
  searchOpenings,
  showLine,
  showParsed,
  VOLUMES,
  type OpeningFilters,
} from "@/lib/openings/explorer";
import { pageUrl } from "@/lib/site";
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
        "h-7 min-w-7 rounded-md border px-2 text-xs text-muted-foreground outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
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
          className="rounded bg-secondary px-2 py-0.5 text-xs font-medium outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
        >
          {san}
        </button>
      ))}
    </div>
  );
}

function SearchColumn({ initialQuery }: { initialQuery: string }) {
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

  return (
    <div className="flex min-h-0 flex-col gap-3 p-3 lg:h-full">
      <div className="space-y-2">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            value={query}
            onChange={(event) => search(event.target.value)}
            placeholder="e4 e5 Nf3, Sicilia, B90, FEN, PGN"
            aria-label="Tìm khai cuộc theo tên, mã ECO, nước đi, FEN hoặc PGN"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className="h-10 px-8.5"
          />
          {query && (
            <button
              type="button"
              aria-label="Xóa tìm kiếm"
              onClick={() => setQuery("")}
              className="absolute top-1/2 right-1.5 grid size-7 -translate-y-1/2 place-items-center rounded text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-4" aria-hidden />
            </button>
          )}
        </div>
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
      </div>
      <div
        data-scroll-panel
        className="thin-scroll -mx-1 max-h-56 min-h-0 flex-1 overflow-y-auto px-1 md:max-h-[36rem] lg:max-h-none"
      >
        {failed && (
          <p className="text-sm text-muted-foreground">
            Không tải được dữ liệu khai cuộc. Tải lại trang để thử lại.
          </p>
        )}
        {!book && !failed && (
          <div className="space-y-2">
            {Array.from({ length: 8 }, (_, index) => (
              <Skeleton key={index} className="h-7 w-full" />
            ))}
          </div>
        )}
        {book &&
          (view === "tree" ? (
            <OpeningTree book={book} />
          ) : (
            <OpeningResults
              key={`${query}${filters.volume}${filters.side}`}
              openings={results}
            />
          ))}
      </div>
    </div>
  );
}

function AnalyseLink() {
  const href = useWorkbench(
    useShallow((state) => {
      const root = state.tree.nodes[state.tree.root].fen;
      const params = new URLSearchParams({ side: state.orientation });
      if (root === START_FEN) {
        params.set(
          "moves",
          pathTo(state.tree, state.leaf)
            .flatMap((node) => (node.move ? [node.move.san] : []))
            .join(" "),
        );
      } else params.set("fen", state.tree.nodes[state.current].fen);
      return `/analysis?${params}`;
    }),
  );
  return (
    <Button asChild size="sm">
      <Link href={href} prefetch={false}>
        <Microscope aria-hidden /> Phân tích
      </Link>
    </Button>
  );
}

export function ExplorerScreen() {
  const params = useSearchParams();
  const moves = params.get("moves");
  const side = params.get("side");
  const query = params.get("q");
  const [initial, setInitial] = useState({ query: query ?? "", version: 0 });

  if (query !== null && query !== initial.query) {
    setInitial({ query, version: initial.version + 1 });
  }

  useEffect(() => {
    if (moves === null && query === null) return;
    if (moves) {
      try {
        showLine(moves);
      } catch {
        showParsed(parseInput(moves));
      }
    }
    if (query) showParsed(parseInput(query));
    if (side === "white" || side === "black") {
      explorerStore.setState({ orientation: side });
    }
    window.history.replaceState(null, "", pageUrl("/openings"));
  }, [moves, query, side]);

  return (
    <WorkbenchProvider store={explorerStore} engine={false}>
      <div className="grid md:grid-cols-[16rem_minmax(0,1fr)] lg:h-full lg:grid-cols-[16rem_minmax(0,1fr)_17rem] xl:grid-cols-[18rem_minmax(0,1fr)_19rem] 2xl:grid-cols-[22rem_minmax(0,1fr)_23rem]">
        <aside className="bg-panel md:border-r lg:min-h-0">
          <SearchColumn key={initial.version} initialQuery={initial.query} />
        </aside>
        <section className="flex min-w-0 flex-col gap-2 p-3 lg:min-h-0">
          <div className="flex min-h-9 flex-wrap items-center gap-2">
            <OpeningTitle fallback="Tra cứu khai cuộc" />
            <SaveEntryDialog />
            <AnalyseLink />
          </div>
          <BoardPane
            engine={false}
            footer={
              <LineStrip className="thin-scroll max-h-14 overflow-y-auto" />
            }
          />
        </section>
        <aside className="flex min-h-0 flex-col border-t bg-panel md:col-span-2 lg:col-span-1 lg:border-t-0 lg:border-l">
          <Tabs defaultValue="book" className="min-h-0 flex-1 gap-0">
            <TabsList
              variant="line"
              className="w-full shrink-0 justify-start border-b px-2"
            >
              <TabsTrigger value="book" className="flex-none">
                Nước tiếp theo
              </TabsTrigger>
              <TabsTrigger value="strategy" className="flex-none">
                Chiến lược
              </TabsTrigger>
            </TabsList>
            <TabsContent
              value="book"
              className="thin-scroll min-h-0 flex-1 overflow-y-auto"
            >
              <BookPanel />
            </TabsContent>
            <TabsContent
              value="strategy"
              className="thin-scroll min-h-0 flex-1 overflow-y-auto"
            >
              <StrategyPanel />
            </TabsContent>
          </Tabs>
        </aside>
      </div>
    </WorkbenchProvider>
  );
}
