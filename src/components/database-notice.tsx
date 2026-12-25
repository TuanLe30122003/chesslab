import { DatabaseZap } from "lucide-react";

export function DatabaseNotice({ what }: { what: string }) {
  return (
    <div
      role="alert"
      className="flex max-w-xl gap-3 rounded-md border bg-panel p-4 text-sm"
    >
      <DatabaseZap
        className="mt-0.5 size-5 shrink-0 text-muted-foreground"
        aria-hidden
      />
      <div>
        <p className="font-semibold">Chưa kết nối được cơ sở dữ liệu</p>
        <p className="mt-1 text-muted-foreground">
          {what} cần PostgreSQL. Mở terminal ở thư mục dự án, chạy{" "}
          <code className="font-mono text-foreground">npm run db:up</code> rồi
          tải lại trang. Bàn cờ, engine và dữ liệu khai cuộc vẫn dùng được bình
          thường.
        </p>
      </div>
    </div>
  );
}
