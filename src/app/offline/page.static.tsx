import type { Metadata } from "next";
import Link from "next/link";
import { RetryButton } from "@/components/offline/retry-button";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Không có mạng" };

export default function OfflinePage() {
  return (
    <div className="p-6">
      <h1 className="text-xl font-semibold">Trang này chưa có trong máy</h1>
      <p className="mt-2 mb-4 max-w-prose text-sm text-muted-foreground">
        Bạn đang không có mạng và trang này chưa được tải về. Khi có mạng, mở
        Tổng quan để tải thêm bài viết khai cuộc.
      </p>
      <div className="flex gap-2">
        <RetryButton />
        <Button asChild variant="secondary">
          <Link href="/">Về Tổng quan</Link>
        </Button>
      </div>
    </div>
  );
}
