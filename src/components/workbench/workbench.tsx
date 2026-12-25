"use client";

import type { ReactNode } from "react";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useMediaQuery } from "@/hooks/use-media-query";
import type { WorkbenchStore } from "@/lib/analysis/workbench-store";
import { AnnotationEditor } from "./annotation-editor";
import { BoardPane } from "./board-pane";
import { BookPanel } from "./book-panel";
import { WorkbenchProvider } from "./context";
import { EnginePanel } from "./engine-panel";
import { EvalGraph } from "./eval-graph";
import { LiveCardButton } from "./live-card-button";
import { MovePanel } from "./move-panel";
import { StrategyPanel } from "./strategy-panel";
import { TopMovesPanel } from "./top-moves-panel";

export interface ExtraTab {
  value: string;
  label: string;
  content: ReactNode;
}

function SidePanels({ extraTabs }: { extraTabs: ExtraTab[] }) {
  const tabs: ExtraTab[] = [
    { value: "moves", label: "Nước đi", content: <MovePanel /> },
    { value: "top", label: "Top 5", content: <TopMovesPanel /> },
    { value: "book", label: "Khai cuộc", content: <BookPanel /> },
    { value: "strategy", label: "Chiến lược", content: <StrategyPanel /> },
    { value: "notes", label: "Ghi chú", content: <AnnotationEditor /> },
    ...extraTabs,
  ];

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-panel">
      <EnginePanel />
      <Tabs defaultValue="moves" className="min-h-0 flex-1 gap-0">
        <TabsList
          variant="line"
          className="w-full shrink-0 justify-start overflow-x-auto border-b px-2"
        >
          {tabs.map(({ value, label }) => (
            <TabsTrigger key={value} value={value} className="flex-none">
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        {tabs.map(({ value, content }) => (
          <TabsContent
            key={value}
            value={value}
            className={
              value === "moves"
                ? "flex min-h-0 flex-1 flex-col"
                : "thin-scroll min-h-0 flex-1 overflow-y-auto"
            }
          >
            {content}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}

const NO_TABS: ExtraTab[] = [];

export function Workbench({
  store,
  header,
  extraTabs = NO_TABS,
}: {
  store: WorkbenchStore;
  header: ReactNode;
  extraTabs?: ExtraTab[];
}) {
  const wide = useMediaQuery("(min-width: 1024px)", true);

  return (
    <WorkbenchProvider store={store}>
      <div className="flex flex-col lg:h-full">
        <header className="flex min-h-13 shrink-0 flex-wrap items-center gap-2 border-b px-3 py-2">
          {header}
          <LiveCardButton />
        </header>
        {wide ? (
          <ResizablePanelGroup
            orientation="horizontal"
            className="min-h-0 flex-1"
          >
            <ResizablePanel defaultSize="64%" minSize="420px">
              <div className="flex h-full flex-col gap-2 p-3">
                <BoardPane />
                <div className="h-24 shrink-0 rounded-md bg-panel xl:h-28">
                  <EvalGraph />
                </div>
              </div>
            </ResizablePanel>
            <ResizableHandle withHandle />
            <ResizablePanel defaultSize="36%" minSize="320px">
              <div className="flex h-full flex-col">
                <SidePanels extraTabs={extraTabs} />
              </div>
            </ResizablePanel>
          </ResizablePanelGroup>
        ) : (
          <div className="flex flex-col">
            <div className="mx-auto w-full max-w-2xl p-2">
              <BoardPane />
            </div>
            <div className="h-24 bg-panel">
              <EvalGraph />
            </div>
            <div className="flex min-h-[32rem] flex-col">
              <SidePanels extraTabs={extraTabs} />
            </div>
          </div>
        )}
      </div>
    </WorkbenchProvider>
  );
}
