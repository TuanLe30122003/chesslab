"use client";

import { FlaskConical } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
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
import { useCurrentOpening } from "@/components/workbench/book-panel";
import { useWorkbenchStore } from "@/components/workbench/context";
import { studyHref } from "@/lib/site";
import { library } from "@/library";

function SaveForm({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const store = useWorkbenchStore();
  const found = useCurrentOpening();
  const [title, setTitle] = useState(found?.opening.name ?? "");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    const result = await library.createStudy(title, store.getState());
    setSaving(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    onDone();
    router.push(studyHref(result.data));
  };

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (title.trim()) void save();
      }}
    >
      <Input
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        aria-label="Tên nghiên cứu"
        placeholder="Tên nghiên cứu"
        maxLength={160}
      />
      <DialogFooter>
        <Button type="submit" disabled={saving || !title.trim()}>
          {saving ? "Đang lưu" : "Tạo nghiên cứu"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function SaveAsStudy({ open: given, onOpenChange }: DialogControl) {
  const [own, setOwn] = useState(false);
  const open = given ?? own;
  const setOpen = onOpenChange ?? setOwn;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {given === undefined && (
        <DialogTrigger asChild>
          <Button size="sm">
            <FlaskConical aria-hidden /> Lưu thành nghiên cứu
          </Button>
        </DialogTrigger>
      )}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Lưu thành nghiên cứu</DialogTitle>
          <DialogDescription>
            Chép toàn bộ cây biến thể, ghi chú và mũi tên sang một nghiên cứu mới.
          </DialogDescription>
        </DialogHeader>
        <SaveForm onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
