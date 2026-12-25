(() => {
  if (window.crossOriginIsolated || !window.isSecureContext) return;
  if (!("serviceWorker" in navigator)) return;

  const MARK = "chesslab-isolated";
  let busy = false;
  for (const type of ["pointerdown", "keydown", "input"]) {
    window.addEventListener(type, () => (busy = true), {
      capture: true,
      once: true,
    });
  }

  const restart = () => {
    if (busy || sessionStorage.getItem(MARK)) return;
    sessionStorage.setItem(MARK, "1");
    const [entry] = performance.getEntriesByType("navigation");
    if (entry && entry.name !== window.location.href) {
      window.location.replace(entry.name);
    } else window.location.reload();
  };

  const script = new URL("isolation-worker.js", document.currentScript.src);
  if (navigator.serviceWorker.controller) restart();
  else navigator.serviceWorker.addEventListener("controllerchange", restart);
  navigator.serviceWorker.register(script).catch(() => undefined);
})();
