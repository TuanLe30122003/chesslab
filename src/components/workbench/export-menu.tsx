"use client";

import { Share } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { writePgn } from "@/lib/analysis/pgn";
import { slugify } from "@/lib/openings/slug";
import { useWorkbenchStore } from "./context";

export function useExportActions(title?: string) {
  const store = useWorkbenchStore();

  const pgn = () =>
    writePgn(store.getState().tree, title ? { Event: title } : {});

  const copy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`Đã sao chép ${label}`);
    } catch {
      toast.error("Trình duyệt không cho sao chép");
    }
  };

  const download = () => {
    const url = URL.createObjectURL(
      new Blob([pgn()], { type: "application/x-chess-pgn" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `${slugify(title ?? "") || "chesslab"}.pgn`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return [
    {
      label: "Sao chép FEN",
      run: () => {
        const { tree, current } = store.getState();
        void copy(tree.nodes[current].fen, "FEN");
      },
    },
    { label: "Sao chép PGN", run: () => void copy(pgn(), "PGN") },
    { label: "Tải file PGN", run: download },
  ];
}

export function ExportMenu({ title }: { title?: string }) {
  const actions = useExportActions(title);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary" size="sm">
          <Share aria-hidden /> Xuất
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {actions.map(({ label, run }) => (
          <DropdownMenuItem key={label} onSelect={run}>
            {label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
