import { openNetwork, type Network } from "./network";
import type { Picture } from "./picture";
import { readBoard, type BoardReading } from "./read-board";

const LONGEST = 3200;

let network: Promise<Network> | null = null;

const loadNetwork = () =>
  (network ??= import("./pieces.json").then(({ default: saved }) =>
    openNetwork(saved),
  ));

async function decode(file: Blob): Promise<Picture> {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, LONGEST / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Trình duyệt không đọc được ảnh");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

export async function readPicture(file: Blob): Promise<BoardReading | string> {
  try {
    const [picture, pieces] = await Promise.all([decode(file), loadNetwork()]);
    return readBoard(picture, pieces) ?? "Không thấy bàn cờ trong ảnh này.";
  } catch {
    return "Không mở được ảnh này.";
  }
}

export const pictureIn = (data: DataTransfer | null) =>
  [...(data?.files ?? [])].find((file) => file.type.startsWith("image/")) ??
  null;
