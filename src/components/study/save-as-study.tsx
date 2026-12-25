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
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useCurrentOpening } from "@/components/workbench/book-panel";
import { useWorkbenchStore } from "@/components/workbench/context";
import { toStudyPayload } from "@/lib/analysis/study";
import { createStudy } from "@/server/actions/studies";

function SaveForm({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const store = useWorkbenchStore();
  const found = useCurrentOpening();
  const [title, setTitle] = useState(found?.opening.name ?? "");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    const result = await createStudy(title, toStudyPayload(store.getState()));
    setSaving(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    onDone();
    router.push(`/study/${result.data}`);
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

export function SaveAsStudy() {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <FlaskConical aria-hidden /> Lưu thành nghiên cứu
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Lưu thành nghiên cứu</DialogTitle>
          <DialogDescription>
            Chép toàn bộ cây biến thể, ghi chú và mũi tên sang một nghiên cứu mới
            trong cơ sở dữ liệu.
          </DialogDescription>
        </DialogHeader>
        <SaveForm onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
