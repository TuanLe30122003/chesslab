"use client";

import { FileUp, Import } from "lucide-react";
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
import { useWorkbench } from "./context";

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
  const load = useWorkbench((state) => state.load);
  const [own, setOwn] = useState(false);
  const open = given ?? own;
  const setOpen = onOpenChange ?? setOwn;
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);

  const submit = () => {
    const result = readPosition(text);
    if (typeof result === "string") {
      setError(result);
      return;
    }
    load({ tree: result });
    setOpen(false);
    setText("");
    setError(null);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {given === undefined && (
        <DialogTrigger asChild>
          <Button variant="secondary" size="sm">
            <Import aria-hidden /> Nhập
          </Button>
        </DialogTrigger>
      )}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nhập thế cờ hoặc ván cờ</DialogTitle>
          <DialogDescription>
            Nhận FEN, PGN (cả biến thể và ghi chú) hoặc chuỗi nước đi như e4 e5
            Nf3. Bấm Hoàn tác nếu muốn lấy lại bàn cờ hiện tại.
          </DialogDescription>
        </DialogHeader>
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
          <Button variant="secondary" onClick={() => file.current?.click()}>
            <FileUp aria-hidden /> Chọn file
          </Button>
          <Button onClick={submit}>Nhập vào bàn cờ</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
