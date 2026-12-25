"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { MiniBoard } from "@/components/board/mini-board";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useBook } from "@/hooks/use-book";
import { parseInput } from "@/lib/chess/input";
import { START_FEN } from "@/lib/chess/position";

const EXAMPLES = ["e4 e5 Nf3 Nc6 Bb5", "Sicilia", "Caro-Kann", "E97"];

export function QuickSearch() {
  const router = useRouter();
  const { book } = useBook();
  const [query, setQuery] = useState("");
  const parsed = useMemo(() => parseInput(query), [query]);

  const line = parsed.kind === "moves" ? parsed.line.moves : [];
  const last = line[line.length - 1];
  const found = book?.deepestOpening(line.map((move) => move.fen));

  const open = (text: string) =>
    router.push(`/openings?${new URLSearchParams({ q: text })}`);

  return (
    <div className="grid items-center gap-6 sm:grid-cols-[1fr_13rem]">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          Bạn muốn xem khai cuộc nào?
        </h1>
        <form
          className="mt-5 flex max-w-xl gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (query.trim()) open(query.trim());
          }}
        >
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Gõ nước đi: e4 c5 Nf3"
            aria-label="Tìm khai cuộc theo nước đi, tên hoặc mã ECO"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className="h-11 text-base"
          />
          <Button type="submit" className="h-11 px-4" disabled={!query.trim()}>
            Xem <ArrowRight aria-hidden />
          </Button>
        </form>
        <p className="mt-3 min-h-6 text-sm" aria-live="polite">
          {found ? (
            <>
              <span className="mr-2 font-mono text-xs text-book">
                {found.opening.eco}
              </span>
              <span className="font-medium">{found.opening.name}</span>
            </>
          ) : (
            <span className="flex flex-wrap gap-x-3 gap-y-1 text-muted-foreground">
              {EXAMPLES.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => open(example)}
                  className="rounded outline-none hover:text-foreground pointer-coarse:min-h-11 hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {example}
                </button>
              ))}
            </span>
          )}
        </p>
      </div>
      <MiniBoard
        fen={last?.fen ?? START_FEN}
        lastMove={last}
        label="Thế cờ theo các nước vừa gõ"
        className="mx-auto max-w-52"
      />
    </div>
  );
}
