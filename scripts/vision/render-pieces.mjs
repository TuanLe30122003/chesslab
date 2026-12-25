import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import {
  ChessBishop,
  ChessKing,
  ChessKnight,
  ChessPawn,
  ChessQueen,
  ChessRook,
} from "lucide-react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { defaultPieces } from "react-chessboard";

const folder = process.argv[2];
if (!folder) throw new Error("Usage: render-pieces.mjs <output folder>");

const SIZE = 192;
const KINDS = ["K", "Q", "R", "B", "N", "P"];
const FONTS = ["Apple Symbols", "Arial Unicode MS", "Zapf Dingbats"];
const ICONS = [
  ChessKing,
  ChessQueen,
  ChessRook,
  ChessBishop,
  ChessKnight,
  ChessPawn,
];

const drawings = [
  ...["w", "b"].flatMap((side) =>
    KINDS.map((kind) => ({
      name: `board-${side}${kind}`,
      markup: renderToStaticMarkup(createElement(defaultPieces[side + kind])),
    })),
  ),
  ...KINDS.map((kind, index) => ({
    name: `icon-w${kind}`,
    markup: renderToStaticMarkup(
      createElement(ICONS[index], { color: "#000", strokeWidth: 1.4 }),
    ),
  })),
];

const browser = await chromium.launch({ channel: "chrome" });
const page = await browser.newPage();
await mkdir(folder, { recursive: true });

const save = (name, url) =>
  writeFile(
    join(folder, `${name}.png`),
    Buffer.from(url.split(",")[1], "base64"),
  );

for (const { name, markup } of drawings) {
  const url = await page.evaluate(
    async ({ markup, size }) => {
      const holder = document.createElement("div");
      holder.innerHTML = markup;
      const svg = holder.querySelector("svg");
      svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      svg.setAttribute("width", String(size));
      svg.setAttribute("height", String(size));
      const image = new Image();
      image.src = `data:image/svg+xml,${encodeURIComponent(svg.outerHTML)}`;
      await image.decode();
      const canvas = new OffscreenCanvas(size, size);
      canvas.getContext("2d").drawImage(image, 0, 0, size, size);
      const blob = await canvas.convertToBlob();
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.readAsDataURL(blob);
      });
    },
    { markup, size: SIZE },
  );
  await save(name, url);
}

for (const [index, font] of FONTS.entries()) {
  for (const [offset, kind] of KINDS.entries()) {
    for (const [side, first] of [
      ["w", 0x2654],
      ["b", 0x265a],
    ]) {
      const url = await page.evaluate(
        ({ font, text, size }) => {
          const canvas = document.createElement("canvas");
          canvas.width = canvas.height = size;
          const context = canvas.getContext("2d");
          context.font = `${size * 0.9}px "${font}"`;
          const box = context.measureText(text);
          const width = box.actualBoundingBoxRight + box.actualBoundingBoxLeft;
          context.fillText(
            text,
            (size - width) / 2 + box.actualBoundingBoxLeft,
            size * 0.94 - box.actualBoundingBoxDescent,
          );
          return canvas.toDataURL();
        },
        { font, text: String.fromCodePoint(first + offset, 0xfe0e), size: SIZE },
      );
      await save(`font${index}-${side}${kind}`, url);
    }
  }
}
await browser.close();
