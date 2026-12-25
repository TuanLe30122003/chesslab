"use client";

import {
  memo,
  useCallback,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from "react";
import {
  Chessboard,
  defaultArrowOptions,
  type Arrow,
  type PieceDropHandlerArgs,
  type PieceHandlerArgs,
  type SquareHandlerArgs,
} from "react-chessboard";
import type { ArrowMark, MarkColor } from "@/lib/analysis/tree";
import {
  isPromotion,
  positionStatus,
  type PromotionPiece,
  type Side,
} from "@/lib/chess/position";
import { ARROW_COLORS, ENGINE_ARROW, SQUARE_COLORS } from "./colors";
import { PromotionPicker } from "./promotion-picker";

const FILES = "abcdefgh";
const NO_ARROWS: ArrowMark[] = [];
const NO_SQUARES: Record<string, MarkColor> = {};

const DARK_SQUARE: CSSProperties = { backgroundColor: "var(--board-dark)" };
const LIGHT_SQUARE: CSSProperties = { backgroundColor: "var(--board-light)" };
const DARK_NOTATION: CSSProperties = { color: "var(--board-light)" };
const LIGHT_NOTATION: CSSProperties = { color: "var(--board-dark)" };
const NOTATION: CSSProperties = { fontSize: "max(min(9px, 2.6cqw), min(1.7cqw, 13px))", fontWeight: 600 };
const DROP_SQUARE: CSSProperties = {
  boxShadow: "inset 0 0 0 4px rgb(255 255 255 / 0.7)",
};
const GHOST: CSSProperties = { opacity: 0.35 };
const DRAGGING: CSSProperties = { transform: "scale(1.08)" };
const ARROW_OPTIONS = {
  ...defaultArrowOptions,
  opacity: 0.8,
  activeOpacity: 0.55,
  arrowWidthDenominator: 6,
};

const LAST_MOVE = "rgb(250 214 70 / 0.48)";
const SELECTED = "rgb(250 214 70 / 0.62)";
const MOVE_DOT =
  "radial-gradient(circle, rgb(20 25 15 / 0.32) 21%, transparent 22%)";
const CAPTURE_RING =
  "radial-gradient(circle, transparent 56%, rgb(20 25 15 / 0.32) 57%, rgb(20 25 15 / 0.32) 68%, transparent 69%)";
const CHECK =
  "radial-gradient(circle, rgb(230 40 40 / 0.95) 15%, rgb(230 40 40 / 0.55) 48%, transparent 76%)";

export interface BoardProps {
  fen: string;
  orientation: Side;
  lastMove?: { from: string; to: string } | null;
  hint?: string | null;
  hintColor?: string;
  arrows?: ArrowMark[];
  squares?: Record<string, MarkColor>;
  pen?: MarkColor | null;
  onMove?: (from: string, to: string, promotion?: PromotionPiece) => boolean;
  onToggleArrow?: (arrow: ArrowMark) => void;
  onToggleSquare?: (square: string, color: MarkColor) => void;
}

interface Drawing {
  from: string;
  to: string;
  color: MarkColor;
}

const colorFor = (event: PointerEvent): MarkColor => {
  if (event.shiftKey && event.altKey) return "yellow";
  if (event.shiftKey) return "red";
  return event.altKey ? "blue" : "green";
};

function pieceSquare(fen: string, piece: string): string | null {
  const rows = fen.split(" ")[0].split("/");
  for (const [rowIndex, row] of rows.entries()) {
    let file = 0;
    for (const char of row) {
      if (char === piece) return `${FILES[file]}${8 - rowIndex}`;
      file += /\d/.test(char) ? Number(char) : 1;
    }
  }
  return null;
}

export const Board = memo(function Board({
  fen,
  orientation,
  lastMove = null,
  hint = null,
  hintColor = ENGINE_ARROW,
  arrows = NO_ARROWS,
  squares = NO_SQUARES,
  pen = null,
  onMove,
  onToggleArrow,
  onToggleSquare,
}: BoardProps) {
  const id = useId();
  const frame = useRef<HTMLDivElement>(null);
  const [selection, setSelection] = useState<{
    fen: string;
    square: string;
  } | null>(null);
  const [promotion, setPromotion] = useState<{
    fen: string;
    from: string;
    to: string;
  } | null>(null);
  const [drawing, setDrawing] = useState<Drawing | null>(null);

  const status = positionStatus(fen);
  const selected = selection?.fen === fen ? selection.square : null;
  const pendingPromotion = promotion?.fen === fen ? promotion : null;

  const attempt = useCallback(
    (from: string, to: string) => {
      if (!onMove) return false;
      const targets = positionStatus(fen).dests as Map<string, string[]>;
      if (!targets.get(from)?.includes(to)) return false;
      setSelection(null);
      if (isPromotion(fen, from, to)) {
        setPromotion({ fen, from, to });
        return false;
      }
      return onMove(from, to);
    },
    [fen, onMove],
  );

  const handleSquareClick = useCallback(
    ({ square }: SquareHandlerArgs) => {
      if (!onMove || pen) return;
      if (selected && attempt(selected, square)) return;
      const movable = (status.dests as Map<string, string[]>).has(square);
      setSelection(
        movable && square !== selected ? { fen, square } : null,
      );
    },
    [attempt, fen, onMove, pen, selected, status.dests],
  );

  const handleDrop = useCallback(
    ({ sourceSquare, targetSquare }: PieceDropHandlerArgs) =>
      targetSquare !== null &&
      targetSquare !== sourceSquare &&
      attempt(sourceSquare, targetSquare),
    [attempt],
  );

  const handleDrag = useCallback(
    ({ square }: PieceHandlerArgs) => {
      if (square) setSelection({ fen, square });
    },
    [fen],
  );

  const canDrag = useCallback(
    ({ square }: PieceHandlerArgs) =>
      onMove !== undefined &&
      square !== null &&
      (positionStatus(fen).dests as Map<string, string[]>).has(square),
    [fen, onMove],
  );

  const squareStyles = useMemo(() => {
    const layers: Record<string, { color?: string; images: string[] }> = {};
    const layer = (square: string) =>
      (layers[square] ??= { images: [] });

    if (lastMove) {
      layer(lastMove.from).color = LAST_MOVE;
      layer(lastMove.to).color = LAST_MOVE;
    }
    if (status.check) {
      const king = pieceSquare(fen, status.turn === "white" ? "K" : "k");
      if (king) layer(king).images.push(CHECK);
    }
    for (const [square, color] of Object.entries(squares)) {
      layer(square).color = SQUARE_COLORS[color];
    }
    if (selected) {
      layer(selected).color = SELECTED;
      const targets =
        (status.dests as Map<string, string[]>).get(selected) ?? [];
      const occupied = positionPieces(fen);
      for (const target of targets) {
        layer(target).images.push(
          occupied.has(target) ? CAPTURE_RING : MOVE_DOT,
        );
      }
    }

    return Object.fromEntries(
      Object.entries(layers).map(([square, { color, images }]) => [
        square,
        {
          backgroundImage: [
            ...images,
            ...(color ? [`linear-gradient(${color}, ${color})`] : []),
          ].join(", "),
        } satisfies CSSProperties,
      ]),
    );
  }, [fen, lastMove, selected, squares, status]);

  const shownArrows = useMemo<Arrow[]>(() => {
    const list: Arrow[] = arrows.map(({ from, to, color }) => ({
      startSquare: from,
      endSquare: to,
      color: ARROW_COLORS[color],
    }));
    if (
      hint &&
      !arrows.some(({ from, to }) => `${from}${to}` === hint.slice(0, 4))
    ) {
      list.unshift({
        startSquare: hint.slice(0, 2),
        endSquare: hint.slice(2, 4),
        color: hintColor,
      });
    }
    if (drawing && drawing.from !== drawing.to) {
      list.push({
        startSquare: drawing.from,
        endSquare: drawing.to,
        color: ARROW_COLORS[drawing.color],
      });
    }
    return list;
  }, [arrows, drawing, hint, hintColor]);

  const squareAt = (event: PointerEvent): string | null => {
    const bounds = frame.current?.getBoundingClientRect();
    if (!bounds) return null;
    const column = Math.floor(((event.clientX - bounds.left) / bounds.width) * 8);
    const row = Math.floor(((event.clientY - bounds.top) / bounds.height) * 8);
    if (column < 0 || column > 7 || row < 0 || row > 7) return null;
    return orientation === "white"
      ? `${FILES[column]}${8 - row}`
      : `${FILES[7 - column]}${row + 1}`;
  };

  const drawable = onToggleArrow !== undefined || onToggleSquare !== undefined;

  const startDrawing = (event: PointerEvent) => {
    if (!drawable || (event.button !== 2 && !(pen && event.button === 0))) {
      return;
    }
    const square = squareAt(event);
    if (!square) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const color = pen && event.button === 0 ? pen : colorFor(event);
    setDrawing({ from: square, to: square, color });
  };

  const continueDrawing = (event: PointerEvent) => {
    if (!drawing) return;
    const square = squareAt(event);
    if (square && square !== drawing.to) setDrawing({ ...drawing, to: square });
  };

  const finishDrawing = () => {
    if (!drawing) return;
    if (drawing.from === drawing.to) onToggleSquare?.(drawing.from, drawing.color);
    else onToggleArrow?.(drawing);
    setDrawing(null);
  };

  const options = useMemo(
    () => ({
      id,
      position: fen,
      boardOrientation: orientation,
      squareStyles,
      darkSquareStyle: DARK_SQUARE,
      lightSquareStyle: LIGHT_SQUARE,
      darkSquareNotationStyle: DARK_NOTATION,
      lightSquareNotationStyle: LIGHT_NOTATION,
      alphaNotationStyle: { ...NOTATION, position: "absolute", bottom: 1, right: 3 } as CSSProperties,
      numericNotationStyle: { ...NOTATION, position: "absolute", top: 1, left: 3 } as CSSProperties,
      dropSquareStyle: DROP_SQUARE,
      draggingPieceStyle: DRAGGING,
      draggingPieceGhostStyle: GHOST,
      animationDurationInMs: 160,
      allowDragOffBoard: true,
      allowDrawingArrows: false,
      dragActivationDistance: 4,
      arrows: shownArrows,
      arrowOptions: ARROW_OPTIONS,
      clearArrowsOnClick: false,
      clearArrowsOnPositionChange: false,
      allowDragging: onMove !== undefined && !pen,
      canDragPiece: canDrag,
      onPieceDrag: handleDrag,
      onPieceDrop: handleDrop,
      onSquareClick: handleSquareClick,
    }),
    [
      canDrag,
      fen,
      handleDrag,
      handleDrop,
      handleSquareClick,
      id,
      onMove,
      orientation,
      pen,
      shownArrows,
      squareStyles,
    ],
  );

  return (
    <div
      ref={frame}
      data-testid="board"
      data-fen={fen}
      data-pen={pen ?? undefined}
      className="relative aspect-square w-full touch-none overflow-hidden rounded-[4px] select-none [container-type:inline-size]"
      onContextMenu={drawable ? (event) => event.preventDefault() : undefined}
      onPointerDownCapture={startDrawing}
      onPointerMove={continueDrawing}
      onPointerUp={finishDrawing}
      onPointerCancel={() => setDrawing(null)}
    >
      <Chessboard options={options} />
      {pen && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-10 rounded-[4px] border-3"
          style={{ borderColor: ARROW_COLORS[pen] }}
        />
      )}
      {pendingPromotion && (
        <PromotionPicker
          square={pendingPromotion.to}
          side={status.turn}
          orientation={orientation}
          onCancel={() => setPromotion(null)}
          onPick={(piece) => {
            setPromotion(null);
            onMove?.(pendingPromotion.from, pendingPromotion.to, piece);
          }}
        />
      )}
    </div>
  );
});

function positionPieces(fen: string): Set<string> {
  const occupied = new Set<string>();
  fen
    .split(" ")[0]
    .split("/")
    .forEach((row, rowIndex) => {
      let file = 0;
      for (const char of row) {
        if (/\d/.test(char)) file += Number(char);
        else {
          occupied.add(`${FILES[file]}${8 - rowIndex}`);
          file += 1;
        }
      }
    });
  return occupied;
}
