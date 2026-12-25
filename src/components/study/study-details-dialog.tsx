"use client";

import { Pencil } from "lucide-react";
import { useId, useState } from "react";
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { describeStudy } from "@/server/actions/studies";

interface Details {
  id: string;
  title: string;
  description: string;
}

function DetailsForm({ study, onDone }: { study: Details; onDone: () => void }) {
  const id = useId();
  const [title, setTitle] = useState(study.title);
  const [description, setDescription] = useState(study.description);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    const result = await describeStudy(study.id, title, description);
    setSaving(false);
    if (result.ok) onDone();
    else toast.error(result.error);
  };

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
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
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-description`}>Mô tả</Label>
        <Textarea
          id={`${id}-description`}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={10_000}
        />
      </div>
      <DialogFooter>
        <Button type="submit" disabled={saving || !title.trim()}>
          Lưu thay đổi
        </Button>
      </DialogFooter>
    </form>
  );
}

export function StudyDetailsDialog({ study }: { study: Details }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Sửa thông tin ${study.title}`}
        >
          <Pencil />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Thông tin nghiên cứu</DialogTitle>
          <DialogDescription>
            Tên này cũng được ghi vào file PGN khi xuất.
          </DialogDescription>
        </DialogHeader>
        <DetailsForm study={study} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
