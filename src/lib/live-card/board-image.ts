import { placement } from "../chess/placement";
import type { Side } from "../chess/position";

export const BOARD_IMAGE_SIZE = 512;

const CELL = BOARD_IMAGE_SIZE / 8;
const HIGHLIGHT = "rgba(250, 214, 70, 0.48)";

const pieceImages = new Map<string, Promise<HTMLImageElement>>();

async function loadPiece(code: string): Promise<HTMLImageElement> {
  const symbol = document.getElementById(`piece-${code}`);
  if (!symbol) throw new Error(`Thiếu hình quân ${code}`);
  const size = CELL * 2;
  const image = new Image(size, size);
  image.src = `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45" width="${size}" height="${size}">${symbol.innerHTML}</svg>`,
  )}`;
  await image.decode();
  return image;
}

function pieceImage(code: string): Promise<HTMLImageElement> {
  const known = pieceImages.get(code);
  if (known) return known;
  const loading = loadPiece(code);
  pieceImages.set(code, loading);
  loading.catch(() => pieceImages.delete(code));
  return loading;
}

export async function drawBoard({
  fen,
  orientation,
  lastMove,
}: {
  fen: string;
  orientation: Side;
  lastMove: { from: string; to: string } | null;
}): Promise<string> {
  const pieces = await Promise.all(
    placement(fen).map(async (piece) => ({
      ...piece,
      image: await pieceImage(piece.code),
    })),
  );
  const canvas = document.createElement("canvas");
  canvas.width = BOARD_IMAGE_SIZE;
  canvas.height = BOARD_IMAGE_SIZE;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Trình duyệt không vẽ được bàn cờ");

  const colors = getComputedStyle(document.documentElement);
  const light = colors.getPropertyValue("--board-light");
  const dark = colors.getPropertyValue("--board-dark");
  const corner = (column: number, row: number): [number, number] =>
    orientation === "black"
      ? [(7 - column) * CELL, (7 - row) * CELL]
      : [column * CELL, row * CELL];

  for (let index = 0; index < 64; index += 1) {
    const column = index % 8;
    const row = Math.floor(index / 8);
    context.fillStyle = (column + row) % 2 === 1 ? dark : light;
    context.fillRect(...corner(column, row), CELL, CELL);
  }
  if (lastMove) {
    context.fillStyle = HIGHLIGHT;
    for (const square of [lastMove.from, lastMove.to]) {
      const column = square.charCodeAt(0) - 97;
      context.fillRect(...corner(column, 8 - Number(square[1])), CELL, CELL);
    }
  }
  for (const { image, column, row } of pieces) {
    context.drawImage(image, ...corner(column, row), CELL, CELL);
  }
  return canvas.toDataURL("image/png");
}
