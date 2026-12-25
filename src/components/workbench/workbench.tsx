"use client";

import type { ReactNode } from "react";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useWideLayout } from "@/hooks/use-wide-layout";
import type { WorkbenchStore } from "@/lib/analysis/workbench-store";
import { cn } from "@/lib/utils";
import { AnnotationEditor } from "./annotation-editor";
import { BoardPane } from "./board-pane";
import { BookPanel } from "./book-panel";
import { WorkbenchProvider } from "./context";
import { EnginePanel } from "./engine-panel";
import { EvalGraph } from "./eval-graph";
import {
  HANDHELD_FRAME,
  HANDHELD_HEADER,
  HandheldBody,
} from "./handheld-body";
import { LiveCardButton } from "./live-card-button";
import { MovePanel } from "./move-panel";
import { StrategyPanel } from "./strategy-panel";
import { TopMovesPanel } from "./top-moves-panel";

export interface ExtraTab {
  value: string;
  label: string;
  content: ReactNode;
}

function PanelTabs({
  extraTabs,
  handheld = false,
}: {
  extraTabs: ExtraTab[];
  handheld?: boolean;
}) {
  const tabs: ExtraTab[] = [
    {
      value: "moves",
      label: "Nước đi",
      content: <MovePanel handheld={handheld} />,
    },
    { value: "top", label: "Top 5", content: <TopMovesPanel /> },
    { value: "book", label: "Khai cuộc", content: <BookPanel /> },
    { value: "strategy", label: "Chiến lược", content: <StrategyPanel /> },
    { value: "notes", label: "Ghi chú", content: <AnnotationEditor /> },
    ...extraTabs,
  ];

  return (
    <Tabs defaultValue="moves" className="min-h-0 flex-1 gap-0">
      <TabsList
        variant="line"
        className={cn(
          "w-full shrink-0 justify-start overflow-x-auto border-b",
          handheld
            ? "no-scrollbar gap-0 px-1 py-0 group-data-horizontal/tabs:h-11"
            : "px-2",
        )}
      >
        {tabs.map(({ value, label }) => (
          <TabsTrigger
            key={value}
            value={value}
            className={cn("flex-none", handheld && "px-2.5 text-[13px]")}
          >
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
              : "thin-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain"
          }
        >
          {content}
        </TabsContent>
      ))}
    </Tabs>
  );
}

const NO_TABS: ExtraTab[] = [];

export function Workbench({
  store,
  header,
  actions,
  extraTabs = NO_TABS,
}: {
  store: WorkbenchStore;
  header: ReactNode;
  actions: ReactNode;
  extraTabs?: ExtraTab[];
}) {
  const wide = useWideLayout();

  return (
    <WorkbenchProvider store={store}>
      <div className={wide ? "flex h-full flex-col" : HANDHELD_FRAME}>
        <header
          className={
            wide
              ? "flex min-h-13 shrink-0 flex-wrap items-center gap-2 border-b px-3 py-2"
              : HANDHELD_HEADER
          }
        >
          {header}
          {wide && actions}
          <LiveCardButton />
          {!wide && actions}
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
              <div className="flex h-full flex-col bg-panel">
                <EnginePanel />
                <PanelTabs extraTabs={extraTabs} />
              </div>
            </ResizablePanel>
          </ResizablePanelGroup>
        ) : (
          <HandheldBody grip={<EnginePanel compact />}>
            <PanelTabs extraTabs={extraTabs} handheld />
          </HandheldBody>
        )}
      </div>
    </WorkbenchProvider>
  );
}
