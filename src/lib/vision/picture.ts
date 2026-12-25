export interface Picture {
  width: number;
  height: number;
  data: Uint8ClampedArray | Uint8Array;
}

export interface BoardBox {
  left: number;
  top: number;
  square: number;
}

export type Color = [number, number, number];

export const middle = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const half = sorted.length >> 1;
  return sorted.length % 2 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2;
};

export const middleColor = (colors: Color[]): Color => [
  middle(colors.map((color) => color[0])),
  middle(colors.map((color) => color[1])),
  middle(colors.map((color) => color[2])),
];

export const distance = (a: Color, b: Color) =>
  Math.sqrt(
    ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2) / 3,
  );

export const luma = (red: number, green: number, blue: number) =>
  0.299 * red + 0.587 * green + 0.114 * blue;

export function shrink(picture: Picture, longest: number) {
  const scale = Math.max(1, Math.max(picture.width, picture.height) / longest);
  const width = Math.floor(picture.width / scale);
  const height = Math.floor(picture.height / scale);
  const data = new Float32Array(width * height * 3);
  for (let y = 0; y < height; y++) {
    const y0 = Math.floor(y * scale);
    const y1 = Math.max(y0 + 1, Math.floor((y + 1) * scale));
    for (let x = 0; x < width; x++) {
      const x0 = Math.floor(x * scale);
      const x1 = Math.max(x0 + 1, Math.floor((x + 1) * scale));
      let red = 0;
      let green = 0;
      let blue = 0;
      for (let v = y0; v < y1; v++) {
        for (let u = x0; u < x1; u++) {
          const at = (v * picture.width + u) * 4;
          red += picture.data[at];
          green += picture.data[at + 1];
          blue += picture.data[at + 2];
        }
      }
      const count = (y1 - y0) * (x1 - x0);
      const at = (y * width + x) * 3;
      data[at] = red / count;
      data[at + 1] = green / count;
      data[at + 2] = blue / count;
    }
  }
  return { width, height, data, scale };
}

export type Small = ReturnType<typeof shrink>;

export function crop(
  { width, height, data }: Picture,
  left: number,
  top: number,
  size: number,
  side: number,
) {
  const cells = new Float32Array(side * side * 3);
  const step = size / side;
  const points = Math.max(1, Math.ceil(step));
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      const at = (y * side + x) * 3;
      for (let i = 0; i < points; i++) {
        const v = Math.min(
          height - 1,
          Math.max(0, Math.floor(top + (y + (i + 0.5) / points) * step)),
        );
        for (let j = 0; j < points; j++) {
          const u = Math.min(
            width - 1,
            Math.max(0, Math.floor(left + (x + (j + 0.5) / points) * step)),
          );
          const from = (v * width + u) * 4;
          cells[at] += data[from];
          cells[at + 1] += data[from + 1];
          cells[at + 2] += data[from + 2];
        }
      }
      const scale = 1 / (points * points * 255);
      cells[at] *= scale;
      cells[at + 1] *= scale;
      cells[at + 2] *= scale;
    }
  }
  return cells;
}
