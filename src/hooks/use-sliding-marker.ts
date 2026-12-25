import { useEffect, useLayoutEffect, useRef } from "react";

const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

export function useSlidingMarker<
  List extends HTMLElement,
  Marker extends HTMLElement,
>(selector: string, place: (marker: Marker, active: HTMLElement) => void) {
  const list = useRef<List>(null);
  const marker = useRef<Marker>(null);

  useIsomorphicLayoutEffect(() => {
    const items = list.current;
    const mark = marker.current;
    if (!items || !mark) return;
    let shown: HTMLElement | null = null;

    const update = (slide: boolean) => {
      const active = items.querySelector<HTMLElement>(selector);
      mark.style.opacity = active ? "1" : "0";
      if (active) {
        const jump = !slide || !shown?.isConnected;
        if (jump) mark.style.transition = "none";
        place(mark, active);
        if (jump) {
          mark.getBoundingClientRect();
          mark.style.transition = "";
        }
      }
      shown = active;
    };

    const sizes = new ResizeObserver(() => update(false));
    const watch = () => {
      sizes.disconnect();
      sizes.observe(items);
      for (const item of items.children) if (item !== mark) sizes.observe(item);
    };
    const changes = new MutationObserver((records) => {
      if (records.some(({ type }) => type === "childList")) watch();
      const active = items.querySelector<HTMLElement>(selector);
      if (active !== shown) update(true);
    });

    update(false);
    watch();
    changes.observe(items, {
      attributes: true,
      attributeFilter: ["data-state", "aria-current"],
      childList: true,
      subtree: true,
    });
    return () => {
      sizes.disconnect();
      changes.disconnect();
    };
  }, [place, selector]);

  return { list, marker };
}
