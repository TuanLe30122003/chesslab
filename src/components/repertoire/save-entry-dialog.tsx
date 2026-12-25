"use client";

import { BookmarkPlus } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { toast } from "sonner";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useCurrentOpening } from "@/components/workbench/book-panel";
import { useWorkbenchStore } from "@/components/workbench/context";
import { pathTo } from "@/lib/analysis/tree";
import { formatLine, START_FEN, type Side } from "@/lib/chess/position";
import { library } from "@/library";
import type { RepertoireOption } from "@/server/repertoires";

const NEW_WHITE = "new-white";
const NEW_BLACK = "new-black";
const DEFAULT_NAMES: Record<Side, string> = {
  white: "Repertoire quân Trắng",
  black: "Repertoire quân Đen",
};

function SaveForm({ onDone }: { onDone: () => void }) {
  const id = useId();
  const store = useWorkbenchStore();
  const found = useCurrentOpening();
  const [target] = useState(() => {
    const { tree, current, orientation } = store.getState();
    const fromStart = tree.nodes[tree.root].fen === START_FEN;
    const sans = pathTo(tree, current).flatMap((node) =>
      node.move ? [node.move.san] : [],
    );
    return {
      orientation,
      fen: tree.nodes[current].fen,
      sans: fromStart ? sans : [],
    };
  });
  const [options, setOptions] = useState<RepertoireOption[] | null>(null);
  const [offline, setOffline] = useState(false);
  const [repertoireId, setRepertoireId] = useState("");
  const [title, setTitle] = useState(found?.opening.name ?? "");
  const [group, setGroup] = useState(found?.opening.family ?? "");
  const [kind, setKind] = useState<"LINE" | "POSITION">(
    target.sans.length > 0 ? "LINE" : "POSITION",
  );
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    library
      .repertoireOptions()
      .then((list) => {
        if (!active) return;
        setOptions(list);
        const match = list.find(({ side }) => side === target.orientation);
        setRepertoireId(
          match?.id ?? (target.orientation === "white" ? NEW_WHITE : NEW_BLACK),
        );
      })
      .catch(() => {
        if (active) setOffline(true);
      });
    return () => {
      active = false;
    };
  }, [target.orientation]);

  if (offline) {
    return (
      <p className="text-sm text-muted-foreground">
        Chưa kết nối được cơ sở dữ liệu. Chạy{" "}
        <code className="font-mono text-foreground">npm run db:up</code> rồi mở
        lại hộp này.
      </p>
    );
  }

  const groups =
    options?.find((option) => option.id === repertoireId)?.groups ?? [];

  const save = async () => {
    setSaving(true);
    let destination = repertoireId;
    if (destination === NEW_WHITE || destination === NEW_BLACK) {
      const side = destination === NEW_WHITE ? "white" : "black";
      const created = await library.createRepertoire(DEFAULT_NAMES[side], side);
      if (!created.ok) {
        setSaving(false);
        toast.error(created.error);
        return;
      }
      destination = created.data;
      setRepertoireId(destination);
    }
    const result = await library.addEntry({
      repertoireId: destination,
      groupName: group.trim() || undefined,
      kind,
      title: title.trim(),
      eco: found?.opening.eco ?? null,
      sans: target.sans.join(" "),
      fen: target.fen,
      notes,
    });
    setSaving(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    toast.success("Đã lưu vào repertoire");
    onDone();
  };

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      <p className="rounded-md bg-muted px-3 py-2 text-[13px]">
        {target.sans.length > 0 ? formatLine(target.sans) : target.fen}
      </p>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-title`}>Tên</Label>
        <Input
          id={`${id}-title`}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={160}
          required
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-repertoire`}>Repertoire</Label>
          <Select value={repertoireId} onValueChange={setRepertoireId}>
            <SelectTrigger id={`${id}-repertoire`} className="w-full">
              <SelectValue placeholder="Đang tải" />
            </SelectTrigger>
            <SelectContent>
              {options?.map((option) => (
                <SelectItem key={option.id} value={option.id}>
                  {option.name}
                </SelectItem>
              ))}
              <SelectItem value={NEW_WHITE}>Tạo mới cho Trắng</SelectItem>
              <SelectItem value={NEW_BLACK}>Tạo mới cho Đen</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${id}-kind`}>Loại</Label>
          <Select
            value={kind}
            onValueChange={(value) => setKind(value as "LINE" | "POSITION")}
          >
            <SelectTrigger id={`${id}-kind`} className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="LINE" disabled={target.sans.length === 0}>
                Biến thể
              </SelectItem>
              <SelectItem value="POSITION">Thế cờ quan trọng</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-group`}>Nhóm khai cuộc</Label>
        <Input
          id={`${id}-group`}
          list={`${id}-groups`}
          value={group}
          onChange={(event) => setGroup(event.target.value)}
          maxLength={120}
          placeholder="Để trống nếu không cần"
        />
        <datalist id={`${id}-groups`}>
          {groups.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-notes`}>Ghi chú</Label>
        <Textarea
          id={`${id}-notes`}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          maxLength={10_000}
        />
      </div>
      <DialogFooter>
        <Button
          type="submit"
          disabled={saving || !repertoireId || !title.trim()}
        >
          {saving ? "Đang lưu" : "Lưu vào repertoire"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function SaveEntryDialog({ open: given, onOpenChange }: DialogControl) {
  const [own, setOwn] = useState(false);
  const open = given ?? own;
  const setOpen = onOpenChange ?? setOwn;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {given === undefined && (
        <DialogTrigger asChild>
          <Button variant="secondary" size="sm">
            <BookmarkPlus aria-hidden /> Lưu
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Lưu vào repertoire</DialogTitle>
          <DialogDescription>
            Lưu các nước đi tới thế cờ đang hiển thị trên bàn.
          </DialogDescription>
        </DialogHeader>
        <SaveForm onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
