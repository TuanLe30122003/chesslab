"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { formatLine } from "@/lib/chess/position";
import { showLine } from "@/lib/openings/explorer";
import type { Opening } from "@/lib/openings/types";

const PAGE = 60;

export function OpeningResults({
  openings,
  onPick,
}: {
  openings: Opening[];
  onPick?: () => void;
}) {
  const [limit, setLimit] = useState(PAGE);
  const shown = openings.slice(0, limit);

  return (
    <div data-testid="opening-results">
      <p className="px-2 pb-1 text-xs text-muted-foreground">
        {openings.length === 0
          ? "Không tìm thấy khai cuộc phù hợp."
          : `${openings.length.toLocaleString("vi")} biến thể`}
      </p>
      <ul>
        {shown.map(({ id, eco, name, sans }) => (
          <li key={id}>
            <button
              type="button"
              onClick={() => {
                showLine(sans);
                onPick?.();
              }}
              className="grid w-full grid-cols-[2.5rem_1fr] rounded-md px-2 py-1.5 text-left outline-none hover:bg-accent active:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="pt-px font-mono text-xs text-book">{eco}</span>
              <span className="min-w-0">
                <span className="block text-[13px] leading-snug font-medium">
                  {name}
                </span>
                <span className="line-clamp-2 text-xs text-muted-foreground">
                  {formatLine(sans.split(" "))}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {openings.length > limit && (
        <Button
          variant="ghost"
          size="sm"
          className="mt-1 w-full"
          onClick={() => setLimit(limit + PAGE * 3)}
        >
          Hiện thêm
        </Button>
      )}
    </div>
  );
}
