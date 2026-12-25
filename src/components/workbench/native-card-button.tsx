"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { useBook } from "@/hooks/use-book";
import { positionKey } from "@/lib/chess/position";
import { useEngineStore } from "@/lib/engine/store";
import { pinnedGame } from "@/lib/live-card/pinned-game";
import { onCardChange, sendToCard, type CardState } from "@/lib/native-app";
import { asset } from "@/lib/site";
import { useWorkbenchStore } from "./context";
import { PinButton } from "./pin-button";
import { bestScore } from "./use-review";

const SETTLE_MS = 300;

const currentPage = () => {
  const { pathname, search } = window.location;
  const id = new URLSearchParams(search).get("id");
  return `${pathname.slice(asset("").length)}${id ? `?id=${id}` : ""}`;
};

export function NativeCardButton() {
  const store = useWorkbenchStore();
  const { book } = useBook();
  const [pinned, setPinned] = useState(false);

  const currentGame = useCallback(() => {
    const state = store.getState();
    const engine = useEngineStore.getState();
    return pinnedGame({
      page: currentPage(),
      state,
      evaluations: engine.evaluations,
      currentScore: bestScore(
        engine,
        positionKey(state.tree.nodes[state.current].fen),
      ),
      book,
    });
  }, [book, store]);

  useEffect(() => {
    let mounted = true;
    const follow = ({ pinned: shown, ply }: CardState) => {
      if (!mounted) return;
      if (shown && ply !== null) store.getState().goToPly(ply);
      setPinned(shown);
    };
    sendToCard({ type: "status" }).then(follow, () => undefined);
    const stop = onCardChange(follow);
    return () => {
      mounted = false;
      stop();
      sendToCard({ type: "unpin" }).catch(() => undefined);
    };
  }, [store]);

  useEffect(() => {
    if (!pinned) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let sent = "";
    const send = () => {
      if (timer) clearTimeout(timer);
      timer = null;
      const game = currentGame();
      const text = JSON.stringify(game);
      if (text === sent) return;
      sent = text;
      sendToCard({ type: "update", game }).catch(() => undefined);
    };
    const schedule = () => {
      timer ??= setTimeout(send, SETTLE_MS);
    };
    const flush = () => {
      if (timer) send();
    };
    schedule();
    const stopGame = store.subscribe(schedule);
    const stopEngine = useEngineStore.subscribe(schedule);
    document.addEventListener("visibilitychange", flush);
    return () => {
      if (timer) clearTimeout(timer);
      stopGame();
      stopEngine();
      document.removeEventListener("visibilitychange", flush);
    };
  }, [currentGame, pinned, store]);

  const toggle = async () => {
    try {
      const message = pinned
        ? ({ type: "unpin" } as const)
        : ({ type: "pin", game: currentGame() } as const);
      const state = await sendToCard(message);
      setPinned(state.pinned);
      if (state.pinned) {
        toast.success("Đã ghim ván cờ", {
          description: "Kéo từ mép trên màn hình xuống để xem.",
        });
      }
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Không ghim được ván cờ",
      );
    }
  };

  return <PinButton pinned={pinned} onClick={() => void toggle()} />;
}
