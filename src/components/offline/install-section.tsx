"use client";

import { Check, Download, Loader2, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  downloadOpenings,
  install,
  useOffline,
} from "@/lib/offline/offline";

function InstallSteps() {
  const platform = useOffline((state) => state.platform);
  const prompt = useOffline((state) => state.prompt);
  if (prompt) {
    return (
      <Button onClick={() => void install()}>
        <Smartphone aria-hidden />
        Cài ChessLab
      </Button>
    );
  }
  if (platform === "ios") {
    return (
      <>
        <p>
          Mở trang này bằng Safari, bấm <strong>•••</strong> rồi{" "}
          <strong>Chia sẻ</strong>. Kéo bảng vừa hiện lên trên và chọn{" "}
          <strong>Thêm vào Màn hình chính</strong>.
        </p>
        <p>
          App có chỗ lưu riêng, nên hãy cài trước khi bắt đầu lưu nghiên cứu.
          Nghiên cứu đã tạo trong Safari không tự chuyển sang.
        </p>
      </>
    );
  }
  if (platform === "android") {
    return (
      <p>
        Mở trang này bằng Chrome, bấm menu <strong>⋮</strong>, rồi chọn{" "}
        <strong>Thêm vào màn hình chính</strong>.
      </p>
    );
  }
  return null;
}

function OfflineStatus() {
  const { phase, index, progress, failed } = useOffline();
  if (phase === "checking" || phase === "unsupported") return null;
  if (phase === "complete") {
    return (
      <p className="flex gap-2">
        <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
        Đã tải đủ, dùng được khi không có mạng.
      </p>
    );
  }
  if (phase === "downloading") {
    return (
      <p className="flex gap-2">
        <Loader2
          className="mt-0.5 size-4 shrink-0 animate-spin motion-reduce:animate-none"
          aria-hidden
        />
        Đang tải bài viết khai cuộc: {Math.floor(progress * 100)}%
      </p>
    );
  }
  return (
    <>
      <p>
        {failed
          ? "Chưa tải xong bài viết khai cuộc. Kiểm tra mạng rồi thử lại."
          : "Bàn cờ, engine Lite và cây khai cuộc đã dùng được khi không có mạng."}
      </p>
      <Button variant="secondary" onClick={() => void downloadOpenings()}>
        <Download aria-hidden />
        {failed ? "Tải tiếp" : `Tải thêm bài viết khai cuộc (${index?.megabytes} MB)`}
      </Button>
    </>
  );
}

export function InstallSection() {
  const { phase, platform, prompt, standalone } = useOffline();
  const installable = !standalone && (prompt !== null || platform !== "other");
  if (!installable && (phase === "checking" || phase === "unsupported")) {
    return null;
  }
  return (
    <section aria-label="Cài đặt và dùng offline" className="border-t pt-8">
      <h2 className="mb-3 text-lg font-semibold">
        {installable ? "Cài ChessLab như một app" : "Dùng khi không có mạng"}
      </h2>
      <div className="max-w-prose space-y-3 text-sm text-muted-foreground">
        {installable && <InstallSteps />}
        <OfflineStatus />
      </div>
    </section>
  );
}
