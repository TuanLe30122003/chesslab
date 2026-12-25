import type { PinnedGame } from "./live-card/pinned-game";
import { asset } from "./site";

export interface CardState {
  pinned: boolean;
  ply: number | null;
}

export type CardMessage =
  | { type: "status" }
  | { type: "unpin" }
  | { type: "pin"; game: PinnedGame }
  | { type: "update"; game: PinnedGame };

export type Knock = "light" | "medium";

interface AppWindow extends Window {
  webkit?: {
    messageHandlers?: {
      chesslab?: { postMessage(message: string): Promise<CardState> };
    };
  };
}

const CARD_EVENT = "chesslab-card";
const PICTURE_EVENT = "chesslab-picture";

const appBridge = () =>
  (window as AppWindow).webkit?.messageHandlers?.chesslab;

export const isNativeApp = () =>
  typeof window !== "undefined" && appBridge() !== undefined;

export async function sendToCard(message: CardMessage): Promise<CardState> {
  const bridge = appBridge();
  if (!bridge) throw new Error("Không chạy trong app ChessLab");
  return bridge.postMessage(JSON.stringify(message));
}

export function haptic(strength: Knock) {
  appBridge()
    ?.postMessage(JSON.stringify({ type: "haptic", strength }))
    .catch(() => undefined);
}

export async function takePicture(): Promise<Blob | null> {
  if (!isNativeApp()) return null;
  const response = await fetch(asset("/__picture"), { cache: "no-store" });
  return response.status === 200 ? response.blob() : null;
}

export function onPicture(listener: () => void) {
  window.addEventListener(PICTURE_EVENT, listener);
  return () => window.removeEventListener(PICTURE_EVENT, listener);
}

export function onCardChange(listener: (state: CardState) => void) {
  const handle = (event: Event) =>
    listener((event as CustomEvent<CardState>).detail);
  window.addEventListener(CARD_EVENT, handle);
  return () => window.removeEventListener(CARD_EVENT, handle);
}
