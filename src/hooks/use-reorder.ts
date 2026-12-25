import { useLayoutEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/motion";

const SLIDE: KeyframeAnimationOptions = {
  duration: 260,
  easing: "cubic-bezier(0.22, 1, 0.36, 1)",
};

export function useReorder<List extends HTMLElement>(
  scope: string,
  order: string,
) {
  const list = useRef<List>(null);
  const seen = useRef({ scope, tops: new Map<string, number>() });

  useLayoutEffect(() => {
    const items = [
      ...(list.current?.querySelectorAll<HTMLElement>("[data-key]") ?? []),
    ];
    const tops = new Map(
      items.map((item) => [item.dataset.key ?? "", item.offsetTop]),
    );
    const before = seen.current;
    seen.current = { scope, tops };
    if (before.scope !== scope || before.tops.size === 0) return;
    if (prefersReducedMotion()) return;
    for (const item of items) {
      const key = item.dataset.key ?? "";
      const from = before.tops.get(key);
      const shift = from === undefined ? 0 : from - item.offsetTop;
      if (from === undefined) {
        item.animate([{ opacity: 0 }, { opacity: 1 }], SLIDE);
      } else if (shift !== 0) {
        item.animate(
          [{ transform: `translateY(${shift}px)` }, { transform: "none" }],
          SLIDE,
        );
      }
    }
  }, [order, scope]);

  return list;
}
