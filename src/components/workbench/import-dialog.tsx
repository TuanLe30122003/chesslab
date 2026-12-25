"use client";

import { FileUp, ImageUp, Import } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  type DialogControl,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { parsePgn, PgnError } from "@/lib/analysis/pgn";
import { createTree, type MoveTree } from "@/lib/analysis/tree";
import { parseInput } from "@/lib/chess/input";
import { loadBook } from "@/lib/openings/book";
import { openReading } from "@/lib/vision/follow-game";
import type { BoardReading } from "@/lib/vision/read-board";
import { pictureIn, readPicture } from "@/lib/vision/read-picture";
import { useWorkbenchStore } from "./context";
import { PictureReview } from "./picture-review";

export function readPosition(input: string): MoveTree | string {
  const parsed = parseInput(input);
  if (parsed.kind === "empty") return "Dán FEN, PGN hoặc chuỗi nước đi vào ô.";
  if (parsed.kind === "fen") return createTree(parsed.fen);
  if (parsed.kind === "invalid" && !input.includes("[")) return parsed.message;
  try {
    return parsePgn(input).tree;
  } catch (error) {
    if (parsed.kind === "moves" && !parsed.line.error && !parsed.line.pending) {
      return parsePgn(parsed.line.moves.map((move) => move.san).join(" ")).tree;
    }
    return error instanceof PgnError ? error.message : "Không đọc được nội dung.";
  }
}

export function ImportDialog({ open: given, onOpenChange }: DialogControl) {
  const store = useWorkbenchStore();
  const [own, setOwn] = useState(false);
  const open = given ?? own;
  const setOpen = onOpenChange ?? setOwn;
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [reading, setReading] = useState<BoardReading | null>(null);
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const picture = useRef<HTMLInputElement>(null);

  const read = async (image: Blob) => {
    setBusy(true);
    setError(null);
    const result = await readPicture(image);
    setBusy(false);
    if (typeof result === "string") setError(result);
    else setReading(result);
  };

  const close = () => {
    setOpen(false);
    setText("");
    setError(null);
    setReading(null);
  };

  const submit = () => {
    const result = readPosition(text);
    if (typeof result === "string") {
      setError(result);
      return;
    }
    store.getState().load({ tree: result });
    close();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? setOpen(true) : close())}>
      {given === undefined && (
        <DialogTrigger asChild>
          <Button variant="secondary" size="sm">
            <Import aria-hidden /> Nhập
          </Button>
        </DialogTrigger>
      )}
      <DialogContent
        onPaste={(event) => {
          const image = pictureIn(event.clipboardData);
          if (!image) return;
          event.preventDefault();
          void read(image);
        }}
      >
        <DialogHeader>
          <DialogTitle>
            {reading ? "Thế cờ trong ảnh" : "Nhập thế cờ hoặc ván cờ"}
          </DialogTitle>
          <DialogDescription>
            {reading
              ? "So với ảnh rồi mở. Bấm Hoàn tác nếu muốn lấy lại bàn cờ hiện tại."
              : "Nhận FEN, PGN (cả biến thể và ghi chú), chuỗi nước đi như e4 e5 Nf3, hoặc ảnh chụp màn hình có bàn cờ. Bấm Hoàn tác nếu muốn lấy lại bàn cờ hiện tại."}
          </DialogDescription>
        </DialogHeader>
        {reading ? (
          <PictureReview
            reading={reading}
            onBack={() => setReading(null)}
            onAccept={async (accepted) => {
              openReading(store, accepted, await loadBook().catch(() => null));
              close();
            }}
          />
        ) : (
          <>
        <Textarea
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setError(null);
          }}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-label="FEN, PGN hoặc nước đi"
          aria-invalid={error !== null}
          className="max-h-72 min-h-40 font-mono text-xs"
          placeholder="1. e4 e5 2. Nf3 Nc6 3. Bb5"
        />
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <DialogFooter>
          <input
            ref={picture}
            type="file"
            accept="image/*"
            aria-label="Ảnh bàn cờ"
            className="hidden"
            onChange={(event) => {
              const picked = event.target.files?.[0];
              event.target.value = "";
              if (picked) void read(picked);
            }}
          />
          <input
            ref={file}
            type="file"
            accept=".pgn,.fen,.txt"
            className="hidden"
            onChange={async (event) => {
              const picked = event.target.files?.[0];
              event.target.value = "";
              if (picked) {
                setText(await picked.text());
                setError(null);
              }
            }}
          />
          <Button
            variant="secondary"
            disabled={busy}
            onClick={() => picture.current?.click()}
          >
            <ImageUp aria-hidden /> {busy ? "Đang đọc ảnh" : "Đọc từ ảnh"}
          </Button>
          <Button variant="secondary" onClick={() => file.current?.click()}>
            <FileUp aria-hidden /> Chọn file
          </Button>
          <Button onClick={submit}>Nhập vào bàn cờ</Button>
        </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
