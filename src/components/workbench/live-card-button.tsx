"use client";

import { Pin, PinOff } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useShallow } from "zustand/react/shallow";
import { Button } from "@/components/ui/button";
import { useMediaQuery } from "@/hooks/use-media-query";
import { pathTo } from "@/lib/analysis/tree";
import { VERDICTS } from "@/lib/engine/score";
import { drawBoard } from "@/lib/live-card/board-image";
import {
  handleLiveCardSteps,
  pinLiveCard,
  showLiveCard,
  unpinLiveCard,
  useLiveCard,
} from "@/lib/live-card/live-card";
import { summarizeGame } from "@/lib/live-card/summary";
import { useCurrentOpening } from "./book-panel";
import { useWorkbench, useWorkbenchStore } from "./context";
import { useCurrentScore, useReview } from "./use-review";

const SETTLE_MS = 200;

function useBoardImage(): string | null {
  const node = useWorkbench((state) => state.tree.nodes[state.current]);
  const orientation = useWorkbench((state) => state.orientation);
  const [image, setImage] = useState<string | null>(null);
  const { fen, move } = node;

  useEffect(() => {
    let stale = false;
    drawBoard({ fen, orientation, lastMove: move }).then(
      (drawn) => {
        if (!stale) setImage(drawn);
      },
      () => undefined,
    );
    return () => {
      stale = true;
    };
  }, [fen, move, orientation]);

  return image;
}

function LiveCardContent() {
  const store = useWorkbenchStore();
  const path = useWorkbench(
    useShallow((state) => pathTo(state.tree, state.current)),
  );
  const total = useWorkbench(
    (state) => pathTo(state.tree, state.leaf).length - 1,
  );
  const current = useWorkbench((state) => state.current);
  const score = useCurrentScore();
  const review = useReview(current);
  const found = useCurrentOpening();
  const artwork = useBoardImage();
  const mark = review ? VERDICTS[review.judgement.verdict].mark : "";
  const opening = found ? `${found.opening.eco} ${found.opening.name}` : null;
  const summary = useMemo(
    () => summarizeGame({ path, score, mark, opening }),
    [mark, opening, path, score],
  );
  const { title, artist, album } = summary;
  const ply = path.length - 1;

  useEffect(
    () => handleLiveCardSteps((offset) => store.getState().step(offset)),
    [store],
  );

  useEffect(() => {
    if (!artwork) return;
    const timer = setTimeout(
      () => showLiveCard({ title, artist, album, artwork, ply, total }),
      SETTLE_MS,
    );
    return () => clearTimeout(timer);
  }, [album, artist, artwork, ply, title, total]);

  return null;
}

async function pin() {
  try {
    await pinLiveCard();
    toast.success("Đã ghim ván cờ", {
      description:
        "Kéo từ mép trên màn hình xuống để xem. Nhạc từ app khác sẽ tạm dừng.",
    });
  } catch {
    toast.error("Trình duyệt này không cho ghim ván cờ");
  }
}

export function LiveCardButton() {
  const handheld = useMediaQuery("(pointer: coarse)");
  const { pinned, playing } = useLiveCard();

  useEffect(() => unpinLiveCard, []);

  if (!handheld || !("mediaSession" in navigator)) return null;
  return (
    <>
      {pinned && <LiveCardContent />}
      <Button
        size="sm"
        variant={playing ? "default" : "secondary"}
        aria-pressed={playing}
        onClick={() => (playing ? unpinLiveCard() : void pin())}
      >
        {playing ? <PinOff aria-hidden /> : <Pin aria-hidden />}
        {playing ? "Bỏ ghim" : "Ghim ván cờ"}
      </Button>
    </>
  );
}
