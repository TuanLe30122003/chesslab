"use client";

import { useSearchParams } from "next/navigation";
import { useEffect } from "react";
import {
  analysisStore,
  openInAnalysis,
  startAnalysisSession,
} from "@/lib/analysis/analysis-session";
import { SaveEntryDialog } from "@/components/repertoire/save-entry-dialog";
import { SaveAsStudy } from "@/components/study/save-as-study";
import { pageUrl } from "@/lib/site";
import { ExportMenu } from "./export-menu";
import { ImportDialog } from "./import-dialog";
import { OpeningTitle } from "./opening-title";
import { Workbench } from "./workbench";
import { WorkbenchActions } from "./workbench-actions";

export function AnalysisScreen() {
  const params = useSearchParams();
  const moves = params.get("moves");
  const fen = params.get("fen");
  const side = params.get("side");

  useEffect(() => {
    if (moves || fen) {
      openInAnalysis({ moves, fen, side });
      window.history.replaceState(null, "", pageUrl("/analysis"));
    }
  }, [fen, moves, side]);

  useEffect(startAnalysisSession, []);

  return (
    <Workbench
      store={analysisStore}
      header={
        <OpeningTitle fallback="Bàn phân tích" />
      }
      actions={
        <WorkbenchActions>
          <ImportDialog />
          <ExportMenu />
          <SaveEntryDialog />
          <SaveAsStudy />
        </WorkbenchActions>
      }
    />
  );
}
