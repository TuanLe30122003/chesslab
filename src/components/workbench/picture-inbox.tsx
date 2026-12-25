"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { provideStep, type Outcome } from "@/lib/catch-up";
import { onPicture, takePicture } from "@/lib/native-app";
import type { BoardReading } from "@/lib/vision/read-board";

const PictureReview = dynamic(() =>
  import("./picture-review").then((module) => module.PictureReview),
);

const NOTICE = "picture";
const NOTICE_TIME = 10000;
const LONGEST_LINE = 6;
const TURN = { white: "Trắng đi", black: "Đen đi" };

interface Tally {
  pictures: number;
  moves: number;
  unclear: boolean;
}

const NOTHING: Tally = { pictures: 0, moves: 0, unclear: false };

const loadTools = async () => {
  const [
    { readPicture },
    { openReading },
    { analysisStore, restoreAnalysis, saveAnalysisNow },
    { createTree },
    { formatLine },
    { checkedFen, other },
    book,
  ] = await Promise.all([
    import("@/lib/vision/read-picture"),
    import("@/lib/vision/follow-game"),
    import("@/lib/analysis/analysis-session"),
    import("@/lib/analysis/tree"),
    import("@/lib/chess/position"),
    import("@/lib/vision/position"),
    import("@/lib/openings/book").then(({ loadBook }) =>
      loadBook().catch(() => null),
    ),
  ]);
  return {
    readPicture,
    openReading,
    analysisStore,
    restoreAnalysis,
    saveAnalysisNow,
    createTree,
    formatLine,
    checkedFen,
    other,
    book,
  };
};

export function PictureInbox() {
  const router = useRouter();
  const [reading, setReading] = useState<BoardReading | null>(null);
  const collecting = useRef<Promise<Outcome> | null>(null);
  const waiting = useRef(false);

  const open = useCallback(
    async (seen: BoardReading, before = NOTHING): Promise<Tally> => {
      const {
        analysisStore,
        restoreAnalysis,
        saveAnalysisNow,
        openReading,
        createTree,
        formatLine,
        checkedFen,
        other,
        book,
      } = await loadTools();
      restoreAnalysis();
      const opened = openReading(analysisStore, seen, book);
      if (!opened) {
        toast.dismiss(NOTICE);
        setReading(seen);
        return { ...before, unclear: true };
      }
      setReading(null);
      saveAnalysisNow();
      router.push("/analysis");
      const { squares, turn, orientation } = seen;
      const total = {
        pictures: before.pictures + 1,
        moves: before.moves + opened.moves.length,
        unclear: false,
      };
      if (total.moves > 0) {
        const line =
          total.pictures === 1 && opened.moves.length <= LONGEST_LINE
            ? formatLine(
                opened.moves.map(({ san }) => san),
                opened.from,
              )
            : `${total.moves} nước từ ${total.pictures} ảnh`;
        toast.success(`Đã ghi ${line}`, { id: NOTICE, duration: NOTICE_TIME });
      } else if (opened.followed || !turn) {
        toast.success("Thế cờ này đã có trong ván", {
          id: NOTICE,
          duration: NOTICE_TIME,
        });
      } else {
        const swapped = checkedFen(squares, other(turn));
        toast.success(`Đã đọc từ ảnh: ${TURN[turn]}`, {
          id: NOTICE,
          duration: NOTICE_TIME,
          action: swapped
            ? {
                label: `Đổi thành ${TURN[other(turn)]}`,
                onClick: () =>
                  analysisStore
                    .getState()
                    .load({ tree: createTree(swapped), orientation }),
              }
            : undefined,
        });
      }
      return total;
    },
    [router],
  );

  const read = useCallback(
    async (picture: Blob, before = NOTHING) => {
      toast.loading("Đang đọc bàn cờ trong ảnh", { id: NOTICE });
      const { readPicture } = await loadTools();
      const seen = await readPicture(picture);
      if (typeof seen !== "string") return open(seen, before);
      toast.error(seen, { id: NOTICE });
      return before;
    },
    [open],
  );

  useEffect(() => {
    const drain = async (): Promise<Outcome> => {
      let total = NOTHING;
      while (waiting.current) {
        waiting.current = false;
        let picture = await takePicture().catch(() => null);
        while (picture) {
          total = await read(picture, total);
          picture = await takePicture().catch(() => null);
        }
      }
      if (total.unclear) return "unclear";
      return total.pictures > 0 ? "read" : "none";
    };
    const collect = () => {
      waiting.current = true;
      collecting.current ??= drain().finally(() => {
        collecting.current = null;
      });
      return collecting.current;
    };
    void collect();
    const stopListening = onPicture(() => void collect());
    const withdraw = provideStep("pictures", collect);
    return () => {
      stopListening();
      withdraw();
    };
  }, [read]);

  useEffect(() => {
    const paste = (event: ClipboardEvent) => {
      if (event.defaultPrevented) return;
      const picture = [...(event.clipboardData?.files ?? [])].find((file) =>
        file.type.startsWith("image/"),
      );
      if (!picture) return;
      event.preventDefault();
      void read(picture);
    };
    window.addEventListener("paste", paste);
    return () => window.removeEventListener("paste", paste);
  }, [read]);

  return (
    <Dialog
      open={reading !== null}
      onOpenChange={(shown) => !shown && setReading(null)}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Thế cờ trong ảnh</DialogTitle>
          <DialogDescription>
            So với ảnh rồi mở. Bấm Hoàn tác nếu muốn lấy lại bàn cờ cũ.
          </DialogDescription>
        </DialogHeader>
        {reading && (
          <PictureReview
            reading={reading}
            onAccept={(accepted) => void open(accepted)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
