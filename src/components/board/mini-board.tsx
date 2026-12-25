import { memo } from "react";
import { placement } from "@/lib/chess/placement";
import type { Side } from "@/lib/chess/position";
import { cn } from "@/lib/utils";

const DARK_SQUARES = Array.from({ length: 64 }, (_, index) => index)
  .filter((index) => (Math.floor(index / 8) + index) % 2 === 1)
  .map((index) => `M${index % 8} ${Math.floor(index / 8)}h1v1h-1z`)
  .join("");

export const MiniBoard = memo(function MiniBoard({
  fen,
  orientation = "white",
  lastMove,
  marks,
  label,
  className,
}: {
  fen: string;
  orientation?: Side;
  lastMove?: { from: string; to: string } | null;
  marks?: string[];
  label: string;
  className?: string;
}) {
  const flipped = orientation === "black";
  const place = (column: number, row: number) =>
    flipped ? { x: 7 - column, y: 7 - row } : { x: column, y: row };
  const placeSquare = (square: string) =>
    place(square.charCodeAt(0) - 97, 8 - Number(square[1]));

  return (
    <svg
      viewBox="0 0 8 8"
      role="img"
      aria-label={label}
      className={cn("block aspect-square w-full rounded-[3px]", className)}
    >
      <rect width="8" height="8" className="fill-board-light" />
      <path d={DARK_SQUARES} className="fill-board-dark" />
      {lastMove &&
        [lastMove.from, lastMove.to].map((square) => (
          <rect
            key={square}
            {...placeSquare(square)}
            width="1"
            height="1"
            fill="rgb(250 214 70 / 0.48)"
          />
        ))}
      {marks?.map((square) => (
        <rect
          key={square}
          {...placeSquare(square)}
          width="1"
          height="1"
          fill="rgb(74 144 226 / 0.5)"
        />
      ))}
      {placement(fen).map(({ code, column, row }) => (
        <use
          key={`${column}${row}`}
          href={`#piece-${code}`}
          {...place(column, row)}
          width="1"
          height="1"
        />
      ))}
    </svg>
  );
});
