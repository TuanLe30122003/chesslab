export interface PlacedPiece {
  code: string;
  column: number;
  row: number;
}

export function placement(fen: string): PlacedPiece[] {
  return fen
    .split(" ")[0]
    .split("/")
    .flatMap((text, row) => {
      let column = 0;
      const pieces: PlacedPiece[] = [];
      for (const char of text) {
        if (/\d/.test(char)) {
          column += Number(char);
          continue;
        }
        const color = char === char.toUpperCase() ? "w" : "b";
        pieces.push({ code: `${color}${char.toUpperCase()}`, column, row });
        column += 1;
      }
      return pieces;
    });
}
