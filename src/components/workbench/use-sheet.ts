import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { flushSync } from "react-dom";
import { prefersReducedMotion } from "@/lib/motion";

const RAISED = 0.55;
const START_DISTANCE = 5;
const FLICK_MS = 140;
const SETTLE: KeyframeAnimationOptions = {
  duration: 280,
  easing: "cubic-bezier(0.22, 1, 0.36, 1)",
};

interface Drag {
  pointer: number;
  origin: number;
  moved: boolean;
  height: number;
  shift: number;
  travel: number;
  lastY: number;
  lastTime: number;
  speed: number;
  listening: AbortController;
}

const INTERACTIVE = "button, a, input, [role=switch]";

export function useSheet() {
  const board = useRef<HTMLDivElement>(null);
  const controls = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const dragged = useRef(false);
  const [raised, setRaised] = useState(false);

  const place = (shift: number, height: number) => {
    if (!board.current || !controls.current || !panel.current) return;
    board.current.style.transform = `scale(${(height + shift) / height})`;
    controls.current.style.transform = `translateY(${shift}px)`;
    panel.current.style.transform = `translateY(${shift}px)`;
  };

  const settle = (next: boolean) => {
    const parts = [board.current, controls.current, panel.current];
    const [stage, bar, sheet] = parts;
    if (!stage || !bar || !sheet) return;
    const height = stage.getBoundingClientRect().height;
    const top = sheet.getBoundingClientRect().top;
    for (const part of parts) {
      part?.getAnimations().forEach((animation) => animation.cancel());
    }
    flushSync(() => setRaised(next));
    for (const part of parts) part?.style.removeProperty("transform");
    if (prefersReducedMotion()) return;
    const scale = height / stage.getBoundingClientRect().height;
    const shift = top - sheet.getBoundingClientRect().top;
    stage.animate(
      [{ transform: `scale(${scale})` }, { transform: "none" }],
      SETTLE,
    );
    for (const part of [bar, sheet]) {
      part.animate(
        [{ transform: `translateY(${shift}px)` }, { transform: "none" }],
        SETTLE,
      );
    }
  };

  const follow = (event: PointerEvent) => {
    const active = drag.current;
    if (!active || active.pointer !== event.pointerId) return;
    const distance = event.clientY - active.origin;
    if (!active.moved && Math.abs(distance) < START_DISTANCE) return;
    active.moved = true;
    const elapsed = event.timeStamp - active.lastTime;
    if (elapsed > 0) {
      active.speed = (event.clientY - active.lastY) / elapsed;
      active.lastY = event.clientY;
      active.lastTime = event.timeStamp;
    }
    active.shift = Math.max(
      Math.min(0, active.travel),
      Math.min(Math.max(0, active.travel), distance),
    );
    place(active.shift, active.height);
  };

  const release = (event: PointerEvent) => {
    const active = drag.current;
    if (!active || active.pointer !== event.pointerId) return;
    drag.current = null;
    active.listening.abort();
    if (!active.moved) return;
    dragged.current = true;
    setTimeout(() => {
      dragged.current = false;
    });
    const speed = event.timeStamp - active.lastTime > 80 ? 0 : active.speed;
    const aim = active.shift + speed * FLICK_MS;
    const crossed = Math.abs(aim) > Math.abs(active.travel) / 2;
    settle(
      event.type === "pointerup" && crossed && aim * active.travel > 0
        ? !raised
        : raised,
    );
  };

  const startDrag = (event: ReactPointerEvent<HTMLElement>) => {
    const target = event.target as HTMLElement;
    if (!event.currentTarget.contains(target)) return;
    const control = target.closest(INTERACTIVE);
    if (control && !control.hasAttribute("data-sheet-handle")) return;
    if (!board.current || event.button !== 0 || drag.current) return;
    const height = board.current.offsetHeight;
    const listening = new AbortController();
    drag.current = {
      pointer: event.pointerId,
      origin: event.clientY,
      moved: false,
      height,
      shift: 0,
      travel: raised ? height / RAISED - height : height * (RAISED - 1),
      lastY: event.clientY,
      lastTime: event.timeStamp,
      speed: 0,
      listening,
    };
    const { signal } = listening;
    window.addEventListener("pointermove", follow, { signal });
    window.addEventListener("pointerup", release, { signal });
    window.addEventListener("pointercancel", release, { signal });
  };

  const toggle = () => {
    if (!dragged.current) settle(!raised);
  };

  return { board, controls, panel, raised, startDrag, toggle };
}
