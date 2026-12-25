import { Pin, PinOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function PinButton({
  pinned,
  onClick,
}: {
  pinned: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      size="sm"
      variant={pinned ? "default" : "secondary"}
      aria-pressed={pinned}
      onClick={onClick}
      className={cn(
        "max-md:size-11 max-md:px-0 short:size-11 short:px-0",
        !pinned && "max-md:bg-transparent short:bg-transparent",
      )}
    >
      {pinned ? <PinOff aria-hidden /> : <Pin aria-hidden />}
      <span className="max-md:sr-only short:sr-only">
        {pinned ? "Bỏ ghim" : "Ghim ván cờ"}
      </span>
    </Button>
  );
}
