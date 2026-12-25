"use client";

import { useCurrentOpening } from "./book-panel";

export function OpeningTitle({ fallback }: { fallback: string }) {
  const found = useCurrentOpening();
  return (
    <h1
      className="flex min-w-0 flex-1 items-baseline gap-2 text-sm font-semibold sm:text-base"
      data-testid="opening-title"
    >
      {found ? (
        <>
          <span className="font-mono text-xs font-medium text-book sm:text-sm">
            {found.opening.eco}
          </span>
          <span className="truncate">{found.opening.name}</span>
        </>
      ) : (
        fallback
      )}
    </h1>
  );
}
