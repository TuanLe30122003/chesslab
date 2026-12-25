"use client";

import { Microscope, Waypoints } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { SaveEntryDialog } from "@/components/repertoire/save-entry-dialog";
import { Button } from "@/components/ui/button";
import { BoardPane } from "@/components/workbench/board-pane";
import { WorkbenchProvider } from "@/components/workbench/context";
import { LineStrip } from "@/components/workbench/line-strip";
import { addLine, createTree } from "@/lib/analysis/tree";
import { createWorkbenchStore } from "@/lib/analysis/workbench-store";
import { lineFromSans } from "@/lib/chess/notation";
import type { Side } from "@/lib/chess/position";

export function LineViewer({
  sans,
  side,
  slug,
}: {
  sans: string;
  side: Side;
  slug: string;
}) {
  const [store] = useState(() => {
    const { tree, id } = addLine(createTree(), "0", lineFromSans(sans));
    return createWorkbenchStore({ tree, current: id, orientation: side });
  });
  const query = new URLSearchParams({ moves: sans, side });

  return (
    <WorkbenchProvider store={store} engine={false}>
      <div>
        <BoardPane engine={false} fit={false} />
        <LineStrip className="mt-2" />
        <div className="mt-3 flex flex-wrap gap-2">
        <Button asChild size="sm">
          <Link href={`/analysis?${query}`} prefetch={false}>
            <Microscope aria-hidden /> Phân tích
          </Link>
        </Button>
        <Button asChild size="sm" variant="secondary">
          <Link href={`/openings?${query}&from=${slug}`} prefetch={false}>
            <Waypoints aria-hidden /> Xem trong cây
          </Link>
        </Button>
          <SaveEntryDialog />
        </div>
      </div>
    </WorkbenchProvider>
  );
}
