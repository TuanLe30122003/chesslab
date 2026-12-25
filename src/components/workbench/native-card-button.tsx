"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useBook } from "@/hooks/use-book";
import { provideStep } from "@/lib/catch-up";
import { positionKey } from "@/lib/chess/position";
import { analysed, useEngineStore } from "@/lib/engine/store";
import { pinnedGame } from "@/lib/live-card/pinned-game";
import { onCardChange, sendToCard, type CardState } from "@/lib/native-app";
import { asset } from "@/lib/site";
import { useWorkbenchStore } from "./context";
import { PinButton } from "./pin-button";
import { bestLine } from "./use-review";

const SETTLE_MS = 300;
const ENGINE_PAUSE_MS = 1000;
const ANALYSIS_LIMIT_MS = 15000;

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
      currentLine: bestLine(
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

  const sent = useRef("");

  const send = useCallback(async () => {
    const game = currentGame();
    const text = JSON.stringify(game);
    if (text === sent.current) return;
    sent.current = text;
    await sendToCard({ type: "update", game }).catch(() => undefined);
  }, [currentGame]);

  useEffect(
    () =>
      provideStep("card", async () => {
        await send();
        const { tree, current } = store.getState();
        await analysed(
          positionKey(tree.nodes[current].fen),
          ANALYSIS_LIMIT_MS,
        );
        await send();
      }),
    [send, store],
  );

  useEffect(() => {
    if (!pinned) return;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let due = Infinity;
    const flush = () => {
      if (!timer) return;
      clearTimeout(timer);
      timer = null;
      due = Infinity;
      void send();
    };
    const schedule = (delay: number) => {
      const at = Date.now() + delay;
      if (at >= due) return;
      if (timer) clearTimeout(timer);
      due = at;
      timer = setTimeout(flush, delay);
    };
    sent.current = "";
    schedule(SETTLE_MS);
    const stopGame = store.subscribe(() => schedule(SETTLE_MS));
    const stopEngine = useEngineStore.subscribe(() =>
      schedule(ENGINE_PAUSE_MS),
    );
    document.addEventListener("visibilitychange", flush);
    return () => {
      if (timer) clearTimeout(timer);
      stopGame();
      stopEngine();
      document.removeEventListener("visibilitychange", flush);
    };
  }, [pinned, send, store]);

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
