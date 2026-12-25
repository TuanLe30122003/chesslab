"use client";

import { Plus } from "lucide-react";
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
import type { Side } from "@/lib/chess/position";
import { createRepertoire } from "@/server/actions/repertoire";

function NewForm({
  side,
  onCreated,
}: {
  side: Side;
  onCreated: (id: string) => void;
}) {
  const id = useId();
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);

  const create = async () => {
    setSaving(true);
    const result = await createRepertoire(name, side);
    setSaving(false);
    if (result.ok) onCreated(result.data);
    else toast.error(result.error);
  };

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (name.trim()) void create();
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor={`${id}-name`}>Tên</Label>
        <Input
          id={`${id}-name`}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={side === "white" ? "Trắng với 1. e4" : "Đen chống 1. d4"}
          maxLength={160}
        />
      </div>
      <DialogFooter>
        <Button type="submit" disabled={saving || !name.trim()}>
          Tạo repertoire
        </Button>
      </DialogFooter>
    </form>
  );
}

export function NewRepertoireDialog({
  side,
  onCreated,
}: {
  side: Side;
  onCreated: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const label = side === "white" ? "quân Trắng" : "quân Đen";
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={`Tạo repertoire ${label}`}
        >
          <Plus />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Repertoire {label} mới</DialogTitle>
          <DialogDescription>
            Gom các khai cuộc bạn muốn chơi khi cầm {label}.
          </DialogDescription>
        </DialogHeader>
        <NewForm
          side={side}
          onCreated={(id) => {
            setOpen(false);
            onCreated(id);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
