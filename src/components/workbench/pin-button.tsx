import { Pin, PinOff } from "lucide-react";
import { Button } from "@/components/ui/button";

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
    >
      {pinned ? <PinOff aria-hidden /> : <Pin aria-hidden />}
      {pinned ? "Bỏ ghim" : "Ghim ván cờ"}
    </Button>
  );
}
