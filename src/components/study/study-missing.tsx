import Link from "next/link";
import { Button } from "@/components/ui/button";

export function StudyMissing({ reason }: { reason: string }) {
  return (
    <div className="p-6">
      <h1 className="text-xl font-semibold">Không tìm thấy nghiên cứu</h1>
      <p className="mt-2 mb-4 text-sm text-muted-foreground">{reason}</p>
      <Button asChild>
        <Link href="/study">Về danh sách</Link>
      </Button>
    </div>
  );
}
