"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { studyHref } from "@/lib/site";
import { library } from "@/library";

export function NewStudyForm() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [saving, setSaving] = useState(false);

  const create = async () => {
    setSaving(true);
    const result = await library.createStudy(title);
    setSaving(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    setTitle("");
    router.push(studyHref(result.data));
  };

  return (
    <form
      className="flex max-w-lg gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (title.trim()) void create();
      }}
    >
      <Input
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder="Tên nghiên cứu, ví dụ: Najdorf 6. Bg5"
        aria-label="Tên nghiên cứu mới"
        maxLength={160}
        className="h-9"
      />
      <Button type="submit" size="lg" disabled={saving || !title.trim()}>
        <Plus aria-hidden /> Tạo
      </Button>
    </form>
  );
}
