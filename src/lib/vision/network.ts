export interface SavedNetwork {
  side: number;
  layers: { shape: number[]; scale: number; data: string }[];
}

interface Layer {
  rows: number;
  columns: number;
  values: Float32Array;
}

export interface Network {
  side: number;
  layers: Layer[];
}

const CONVOLUTIONS = 3;
export const CLASSES = 13;

export function openNetwork({ side, layers }: SavedNetwork): Network {
  return {
    side,
    layers: layers.map(({ shape: [rows, columns], scale, data }) => {
      const text = atob(data);
      const values = new Float32Array(text.length);
      for (let i = 0; i < values.length; i++) {
        values[i] = ((text.charCodeAt(i) << 24) >> 24) * scale;
      }
      return { rows, columns, values };
    }),
  };
}

function convolve(
  input: Float32Array,
  side: number,
  depth: number,
  kernel: Layer,
  bias: Layer,
) {
  const width = kernel.columns;
  const half = side >> 1;
  const output = new Float32Array(half * half * width).fill(0);
  const sums = new Float32Array(width);
  for (let y = 0; y < side; y++) {
    for (let x = 0; x < side; x++) {
      sums.set(bias.values);
      for (let i = 0; i < 3; i++) {
        const v = y + i - 1;
        if (v < 0 || v >= side) continue;
        for (let j = 0; j < 3; j++) {
          const u = x + j - 1;
          if (u < 0 || u >= side) continue;
          const from = (v * side + u) * depth;
          const row = (i * 3 + j) * depth;
          for (let c = 0; c < depth; c++) {
            const value = input[from + c];
            if (value === 0) continue;
            const weights = (row + c) * width;
            for (let k = 0; k < width; k++) {
              sums[k] += value * kernel.values[weights + k];
            }
          }
        }
      }
      const at = ((y >> 1) * half + (x >> 1)) * width;
      for (let k = 0; k < width; k++) {
        if (sums[k] > output[at + k]) output[at + k] = sums[k];
      }
    }
  }
  return output;
}

function dense(input: Float32Array, kernel: Layer, bias: Layer) {
  const output = Float32Array.from(bias.values);
  for (let i = 0; i < kernel.rows; i++) {
    const value = input[i];
    if (value === 0) continue;
    const row = i * kernel.columns;
    for (let k = 0; k < kernel.columns; k++) {
      output[k] += value * kernel.values[row + k];
    }
  }
  return output;
}

export function classify({ side, layers }: Network, input: Float32Array) {
  let values = input;
  let size = side;
  let depth = 3;
  for (let i = 0; i < CONVOLUTIONS; i++) {
    values = convolve(values, size, depth, layers[2 * i], layers[2 * i + 1]);
    size >>= 1;
    depth = layers[2 * i].columns;
  }
  const at = CONVOLUTIONS * 2;
  const hidden = dense(values, layers[at], layers[at + 1]).map((value) =>
    Math.max(0, value),
  );
  const scores = dense(hidden, layers[at + 2], layers[at + 3]);
  const top = Math.max(...scores);
  let total = 0;
  for (const score of scores) total += Math.exp(score - top);
  return scores.map((score) => score - top - Math.log(total));
}
