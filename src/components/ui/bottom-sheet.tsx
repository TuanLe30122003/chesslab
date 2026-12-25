"use client";

import { Dialog as DialogPrimitive } from "radix-ui";
import { useRef, useState, type PointerEvent, type ReactNode } from "react";

const CLOSE_DISTANCE = 90;
const CLOSE_SPEED = 0.5;

export function BottomSheet({
  trigger,
  title,
  children,
}: {
  trigger: ReactNode;
  title: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const sheet = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; time: number; speed: number } | null>(null);
  const origin = useRef(0);

  const move = (event: PointerEvent) => {
    const active = drag.current;
    if (!active || !sheet.current) return;
    const elapsed = event.timeStamp - active.time;
    if (elapsed > 0) {
      active.speed = (event.clientY - active.y) / elapsed;
      active.y = event.clientY;
      active.time = event.timeStamp;
    }
    const shift = Math.max(0, event.clientY - origin.current);
    sheet.current.style.transform = `translateY(${shift}px)`;
  };

  const release = (event: PointerEvent) => {
    const active = drag.current;
    drag.current = null;
    if (!active || !sheet.current) return;
    const shift = event.clientY - origin.current;
    const away = shift > CLOSE_DISTANCE || active.speed > CLOSE_SPEED;
    if (away && event.type === "pointerup") {
      setOpen(false);
      return;
    }
    sheet.current.style.transition = "transform 200ms ease-out";
    sheet.current.style.transform = "";
  };

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Trigger asChild>{trigger}</DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40 duration-200 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
        <DialogPrimitive.Content
          ref={sheet}
          aria-describedby={undefined}
          data-testid="bottom-sheet"
          className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[calc(100dvh-2rem)] w-full max-w-xl flex-col rounded-t-2xl bg-popover text-popover-foreground shadow-lg ring-1 ring-foreground/10 outline-none data-open:animate-in data-open:duration-300 data-open:ease-out data-open:slide-in-from-bottom data-closed:animate-out data-closed:duration-200 data-closed:slide-out-to-bottom short:max-h-[calc(100dvh-0.5rem)]"
        >
          <div
            className="shrink-0 cursor-grab touch-none px-4 pt-2 pb-3 select-none"
            onPointerDown={(event) => {
              if (event.button !== 0 || !sheet.current) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              sheet.current.style.transition = "none";
              origin.current = event.clientY;
              drag.current = { y: event.clientY, time: event.timeStamp, speed: 0 };
            }}
            onPointerMove={move}
            onPointerUp={release}
            onPointerCancel={release}
          >
            <div
              aria-hidden
              className="mx-auto mb-3 h-1 w-9 rounded-full bg-muted-foreground/50"
            />
            <DialogPrimitive.Title className="text-base leading-none font-medium">
              {title}
            </DialogPrimitive.Title>
          </div>
          <div className="thin-scroll min-h-0 overflow-y-auto overscroll-contain px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {children}
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
