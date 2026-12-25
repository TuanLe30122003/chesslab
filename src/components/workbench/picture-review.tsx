"use client";

import { RotateCw } from "lucide-react";
import { useState } from "react";
import { MiniBoard } from "@/components/board/mini-board";
import { Button } from "@/components/ui/button";
import type { Side } from "@/lib/chess/position";
import { cn } from "@/lib/utils";
import {
  checkedFen,
  EMPTY,
  positionFen,
  sideInCheck,
} from "@/lib/vision/position";
import { turnAround, type BoardReading } from "@/lib/vision/read-board";

const NAMES: Record<string, string> = {
  K: "Vua trắng",
  Q: "Hậu trắng",
  R: "Xe trắng",
  B: "Tượng trắng",
  N: "Mã trắng",
  P: "Tốt trắng",
  k: "Vua đen",
  q: "Hậu đen",
  r: "Xe đen",
  b: "Tượng đen",
  n: "Mã đen",
  p: "Tốt đen",
};

const TURNS: { side: Side; label: string }[] = [
  { side: "white", label: "Trắng đi" },
  { side: "black", label: "Đen đi" },
];

const squareName = (index: number) =>
  `${"abcdefgh"[index % 8]}${8 - (index >> 3)}`;

const pieceCode = (piece: string) =>
  `${piece === piece.toUpperCase() ? "w" : "b"}${piece.toUpperCase()}`;

function problem(squares: string, turn: Side | null) {
  const count = (piece: string) => squares.split(piece).length - 1;
  if (count("K") !== 1 || count("k") !== 1) {
    return "Mỗi bên phải có đúng một vua.";
  }
  if (!turn) return "Ảnh không cho biết đến lượt bên nào. Bạn chọn giúp nhé.";
  if (checkedFen(squares, turn)) return null;
  const checked = sideInCheck(squares);
  return checked && checked !== turn
    ? `Vua ${checked === "white" ? "trắng" : "đen"} đang bị chiếu nên phải đến lượt bên đó.`
    : "Thế cờ này không hợp lệ. Bạn kiểm tra lại các quân nhé.";
}

export function PictureReview({
  reading: first,
  onAccept,
  onBack,
}: {
  reading: BoardReading;
  onAccept: (reading: BoardReading) => void;
  onBack?: () => void;
}) {
  const [reading, setReading] = useState(first);
  const [selected, setSelected] = useState<number | null>(null);
  const { squares, orientation, turn, doubtful } = reading;
  const wrong = problem(squares, turn);

  const put = (piece: string) => {
    if (selected === null) return;
    setReading({
      ...reading,
      squares:
        squares.slice(0, selected) + piece + squares.slice(selected + 1),
      doubtful: doubtful.filter((index) => index !== selected),
    });
    setSelected(null);
  };

  return (
    <div className="grid gap-3">
      <div className="relative mx-auto w-full max-w-72">
        <MiniBoard
          fen={positionFen(squares, "white")}
          orientation={orientation}
          marks={(selected === null ? doubtful : [selected]).map(squareName)}
          label="Thế cờ đọc được từ ảnh"
        />
        <div className="absolute inset-0 grid grid-cols-8">
          {Array.from({ length: 64 }, (_, place) => {
            const index = orientation === "white" ? place : 63 - place;
            return (
              <button
                key={index}
                type="button"
                aria-label={`${squareName(index)}: ${NAMES[squares[index]] ?? "trống"}`}
                aria-pressed={selected === index}
                className="outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                onClick={() => setSelected(selected === index ? null : index)}
              />
            );
          })}
        </div>
      </div>

      {selected === null ? (
        <p className="min-h-20 text-sm text-muted-foreground">
          {doubtful.length > 0
            ? "Ô tô xanh là chỗ đọc chưa chắc. Chạm vào ô để sửa quân."
            : "Nếu có quân sai, chạm vào ô đó để sửa."}
        </p>
      ) : (
        <div
          role="group"
          aria-label={`Sửa quân ở ${squareName(selected)}`}
          className="grid min-h-20 grid-cols-7 gap-1"
        >
          {["K", "Q", "R", "B", "N", "P", EMPTY, "k", "q", "r", "b", "n", "p"].map(
            (piece) => (
              <button
                key={piece}
                type="button"
                aria-label={NAMES[piece] ?? "Bỏ trống"}
                aria-pressed={squares[selected] === piece}
                className={cn(
                  "grid h-10 place-items-center rounded-md bg-board-dark/70 text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring aria-pressed:ring-2 aria-pressed:ring-primary",
                  piece === EMPTY && "row-span-2 h-full bg-muted",
                )}
                onClick={() => put(piece)}
              >
                {piece === EMPTY ? (
                  "Trống"
                ) : (
                  <svg viewBox="0 0 45 45" className="size-8" aria-hidden>
                    <use href={`#piece-${pieceCode(piece)}`} />
                  </svg>
                )}
              </button>
            ),
          )}
        </div>
      )}

      <div className="flex gap-2">
        {TURNS.map(({ side, label }) => (
          <Button
            key={side}
            variant={turn === side ? "default" : "secondary"}
            aria-pressed={turn === side}
            className="flex-1"
            onClick={() => setReading({ ...reading, turn: side })}
          >
            {label}
          </Button>
        ))}
        <Button
          variant="secondary"
          onClick={() => {
            setReading(turnAround(reading));
            setSelected(null);
          }}
        >
          <RotateCw aria-hidden /> Xoay
        </Button>
      </div>

      <p role="status" className="min-h-5 text-sm text-destructive">
        {wrong}
      </p>

      <div className="flex justify-end gap-2">
        {onBack && (
          <Button variant="secondary" onClick={onBack}>
            Quay lại
          </Button>
        )}
        <Button
          disabled={wrong !== null}
          onClick={() => onAccept({ ...reading, doubtful: [] })}
        >
          Mở thế cờ này
        </Button>
      </div>
    </div>
  );
}
