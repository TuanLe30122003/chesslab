"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatLine, type Side } from "@/lib/chess/position";
import { foldText } from "@/lib/openings/book";
import { analysisHref } from "@/lib/openings/illustration";
import type { Opening } from "@/lib/openings/types";

const PAGE = 24;

export function MemberList({
  members,
  side,
}: {
  members: Pick<Opening, "id" | "eco" | "name" | "sans">[];
  side: Side;
}) {
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const found = useMemo(() => {
    const words = foldText(query).split(/\s+/).filter(Boolean);
    return members.filter(({ eco, name, sans }) => {
      const text = foldText(`${eco} ${name} ${sans}`);
      return words.every((word) => text.includes(word));
    });
  }, [members, query]);

  return (
    <div>
      {members.length > PAGE && (
        <Input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setLimit(PAGE);
          }}
          placeholder="Lọc theo tên, ECO hoặc nước đi"
          aria-label="Lọc biến thể"
          className="mb-3 max-w-sm"
        />
      )}
      <ul className="grid gap-x-8 md:grid-cols-2">
        {found.slice(0, limit).map(({ id, eco, name, sans }) => (
          <li key={id} className="border-b border-border/60">
            <Link
              href={analysisHref(sans, side)}
              prefetch={false}
              className="grid grid-cols-[2.75rem_1fr] rounded-sm py-2 outline-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="pt-0.5 font-mono text-xs text-book">{eco}</span>
              <span className="min-w-0">
                <span className="block text-sm font-medium">{name}</span>
                <span className="block text-xs text-muted-foreground">
                  {formatLine(sans.split(" "))}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {found.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Không có biến thể nào khớp.
        </p>
      )}
      {found.length > limit && (
        <Button
          variant="secondary"
          size="sm"
          className="mt-4"
          onClick={() => setLimit(found.length)}
        >
          Hiện cả {found.length} biến thể
        </Button>
      )}
    </div>
  );
}
