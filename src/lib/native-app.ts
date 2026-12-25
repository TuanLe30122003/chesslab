import type { PinnedGame } from "./live-card/pinned-game";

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

export function onCardChange(listener: (state: CardState) => void) {
  const handle = (event: Event) =>
    listener((event as CustomEvent<CardState>).detail);
  window.addEventListener(CARD_EVENT, handle);
  return () => window.removeEventListener(CARD_EVENT, handle);
}
