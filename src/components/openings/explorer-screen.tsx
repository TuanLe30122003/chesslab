"use client";

import { ChevronLeft, Microscope } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useShallow } from "zustand/react/shallow";
import { SaveEntryDialog } from "@/components/repertoire/save-entry-dialog";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BoardPane } from "@/components/workbench/board-pane";
import { BookPanel } from "@/components/workbench/book-panel";
import { useWorkbench, WorkbenchProvider } from "@/components/workbench/context";
import {
  HANDHELD_FRAME,
  HANDHELD_HEADER,
  HandheldBody,
} from "@/components/workbench/handheld-body";
import { LineStrip } from "@/components/workbench/line-strip";
import { OpeningTitle } from "@/components/workbench/opening-title";
import { StrategyPanel } from "@/components/workbench/strategy-panel";
import { useWideLayout } from "@/hooks/use-wide-layout";
import { pathTo } from "@/lib/analysis/tree";
import { parseInput } from "@/lib/chess/input";
import { START_FEN } from "@/lib/chess/position";
import { explorerStore, showLine, showParsed } from "@/lib/openings/explorer";
import { pageUrl } from "@/lib/site";
import { cn } from "@/lib/utils";
import {
  SearchInput,
  SearchOptions,
  SearchResults,
  useOpeningSearch,
} from "./opening-search";

function SearchColumn({ initialQuery }: { initialQuery: string }) {
  const finder = useOpeningSearch(initialQuery);
  return (
    <div className="flex h-full min-h-0 flex-col gap-3 p-3">
      <div className="space-y-2">
        <SearchInput finder={finder} />
        <SearchOptions finder={finder} />
      </div>
      <div
        data-scroll-panel
        className="thin-scroll -mx-1 min-h-0 flex-1 overflow-y-auto px-1"
      >
        <SearchResults finder={finder} />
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

function BackToArticle({ slug }: { slug: string }) {
  return (
    <Button asChild variant="ghost" size="icon" className="-ml-2">
      <Link href={`/openings/${slug}`} aria-label="Về bài khai cuộc">
        <ChevronLeft />
      </Link>
    </Button>
  );
}

const PANEL = "thin-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain";
const HANDHELD_TAB = "flex-none px-2.5 text-[13px]";

function HandheldExplorer({
  initialQuery,
  article,
}: {
  initialQuery: string;
  article: string | null;
}) {
  const finder = useOpeningSearch(initialQuery);
  const field = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [searching, setSearching] = useState(false);
  const [tab, setTab] = useState("find");
  const started = useWorkbench((state) => state.leaf !== state.tree.root);

  useEffect(() => {
    if (finder.view === "list") list.current?.scrollTo(0, 0);
  }, [finder.query, finder.view]);

  const finish = () => {
    field.current?.blur();
    setSearching(false);
  };

  return (
    <div className={HANDHELD_FRAME}>
      <div className={cn(HANDHELD_HEADER, "pr-3")}>
        {article && !searching && <BackToArticle slug={article} />}
        <SearchInput
          finder={finder}
          field={field}
          onFocus={() => {
            setTab("find");
            setSearching(true);
          }}
          onSubmit={finish}
        />
        {searching && (
          <Button variant="ghost" className="-mr-2" onClick={finish}>
            Xong
          </Button>
        )}
      </div>
      <HandheldBody
        engine={false}
        stowed={searching}
        grip={
          <div className="flex h-11 items-center gap-2 pr-2 pl-3">
            <OpeningTitle fallback="Tra cứu khai cuộc" />
            <SaveEntryDialog />
            <AnalyseLink />
          </div>
        }
      >
        {started && !searching && (
          <LineStrip className="no-scrollbar flex h-10 shrink-0 items-center overflow-x-auto overscroll-contain px-3 whitespace-nowrap" />
        )}
        <Tabs
          value={tab}
          onValueChange={setTab}
          className="min-h-0 flex-1 gap-0"
        >
          <TabsList
            variant="line"
            className="no-scrollbar w-full shrink-0 justify-start gap-0 overflow-x-auto border-b px-1 py-0 group-data-horizontal/tabs:h-11"
          >
            <TabsTrigger value="find" className={HANDHELD_TAB}>
              {finder.view === "tree" ? "Cây khai cuộc" : "Kết quả"}
            </TabsTrigger>
            <TabsTrigger value="book" className={HANDHELD_TAB}>
              Nước tiếp theo
            </TabsTrigger>
            <TabsTrigger value="strategy" className={HANDHELD_TAB}>
              Chiến lược
            </TabsTrigger>
          </TabsList>
          <TabsContent
            ref={list}
            value="find"
            data-scroll-panel
            className={PANEL}
          >
            <div className="space-y-2 p-3">
              <SearchOptions finder={finder} />
              <SearchResults finder={finder} onPick={finish} />
            </div>
          </TabsContent>
          <TabsContent value="book" className={PANEL}>
            <BookPanel />
          </TabsContent>
          <TabsContent value="strategy" className={PANEL}>
            <StrategyPanel />
          </TabsContent>
        </Tabs>
      </HandheldBody>
    </div>
  );
}

export function ExplorerScreen() {
  const wide = useWideLayout();
  const params = useSearchParams();
  const moves = params.get("moves");
  const side = params.get("side");
  const query = params.get("q");
  const from = params.get("from");
  const [initial, setInitial] = useState({ query: query ?? "", version: 0 });

  if (query !== null && query !== initial.query) {
    setInitial({ query, version: initial.version + 1 });
  }

  const linked = moves !== null || query !== null;
  const source = from && /^[a-z0-9-]+$/.test(from) ? from : null;
  const [article, setArticle] = useState(source);
  if (linked && article !== source) setArticle(source);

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

  if (!wide) {
    return (
      <WorkbenchProvider store={explorerStore} engine={false}>
        <HandheldExplorer
          key={initial.version}
          initialQuery={initial.query}
          article={article}
        />
      </WorkbenchProvider>
    );
  }

  return (
    <WorkbenchProvider store={explorerStore} engine={false}>
      <div className="grid h-full grid-cols-[16rem_minmax(0,1fr)_17rem] xl:grid-cols-[18rem_minmax(0,1fr)_19rem] 2xl:grid-cols-[22rem_minmax(0,1fr)_23rem]">
        <aside className="min-h-0 border-r bg-panel">
          <SearchColumn key={initial.version} initialQuery={initial.query} />
        </aside>
        <section className="flex min-h-0 min-w-0 flex-col gap-2 p-3">
          <div className="flex min-h-9 flex-wrap items-center gap-2">
            {article && <BackToArticle slug={article} />}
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
        <aside className="flex min-h-0 flex-col border-l bg-panel">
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
