import { lineFromSans } from "../chess/notation";
import { START_FEN } from "../chess/position";

export interface Illustration {
  fen: string;
  lastMove: { from: string; to: string } | null;
}

export function illustrate(sans: string): Illustration {
  const line = lineFromSans(sans);
  const last = line[line.length - 1];
  return last
    ? { fen: last.fen, lastMove: { from: last.from, to: last.to } }
    : { fen: START_FEN, lastMove: null };
}

export const pawnSkeleton = (fen: string) => {
  const rows = fen
    .split(" ")[0]
    .split("/")
    .map((row) =>
      [...row]
        .flatMap((char) =>
          /\d/.test(char) ? Array<string>(Number(char)).fill(".") : [char],
        )
        .map((char) => (/[pk]/i.test(char) ? char : "."))
        .join("")
        .replace(/\.+/g, (gap) => String(gap.length)),
    );
  return `${rows.join("/")} w - - 0 1`;
};

export const squaresIn = (texts: string[]) => [
  ...new Set(
    texts.flatMap((text) => text.match(/(?<![A-Za-z0-9])[a-h][1-8](?![0-9])/g) ?? []),
  ),
];

export const analysisHref = (sans: string, side: "white" | "black") =>
  `/analysis?${new URLSearchParams({ moves: sans, side })}`;
