export function revealInPanel(element: HTMLElement) {
  const panel = element.closest<HTMLElement>("[data-scroll-panel]");
  if (!panel || panel.scrollHeight <= panel.clientHeight) return;
  const bounds = panel.getBoundingClientRect();
  const { top, bottom } = element.getBoundingClientRect();
  if (top < bounds.top) panel.scrollTop -= bounds.top - top + 8;
  else if (bottom > bounds.bottom) panel.scrollTop += bottom - bounds.bottom + 8;
}
