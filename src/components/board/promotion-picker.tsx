import { defaultPieces } from "react-chessboard";
import type { PromotionPiece, Side } from "@/lib/chess/position";

const PIECES: { piece: PromotionPiece; label: string }[] = [
  { piece: "q", label: "Phong Hậu" },
  { piece: "n", label: "Phong Mã" },
  { piece: "r", label: "Phong Xe" },
  { piece: "b", label: "Phong Tượng" },
];

export function PromotionPicker({
  square,
  side,
  orientation,
  onPick,
  onCancel,
}: {
  square: string;
  side: Side;
  orientation: Side;
  onPick: (piece: PromotionPiece) => void;
  onCancel: () => void;
}) {
  const file = "abcdefgh".indexOf(square[0]);
  const column = orientation === "white" ? file : 7 - file;
  const fromTop = side === orientation;

  return (
    <div
      className="absolute inset-0 z-20 bg-black/45"
      onClick={onCancel}
      role="dialog"
      aria-label="Chọn quân phong cấp"
    >
      <div
        className="absolute flex w-[12.5%] flex-col overflow-hidden rounded-md bg-neutral-100 shadow-xl"
        style={{
          left: `${column * 12.5}%`,
          ...(fromTop ? { top: 0 } : { bottom: 0 }),
          flexDirection: fromTop ? "column" : "column-reverse",
        }}
      >
        {PIECES.map(({ piece, label }) => (
          <button
            key={piece}
            type="button"
            aria-label={label}
            className="aspect-square w-full p-[6%] outline-none hover:bg-neutral-300 focus-visible:bg-neutral-300"
            onClick={(event) => {
              event.stopPropagation();
              onPick(piece);
            }}
          >
            {defaultPieces[
              `${side === "white" ? "w" : "b"}${piece.toUpperCase()}`
            ]()}
          </button>
        ))}
      </div>
    </div>
  );
}
