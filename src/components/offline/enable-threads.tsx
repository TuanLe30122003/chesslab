"use client";

import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";

function subscribe(notify: () => void) {
  const { serviceWorker } = navigator;
  serviceWorker?.addEventListener("controllerchange", notify);
  return () => serviceWorker?.removeEventListener("controllerchange", notify);
}

const reloadUnlocksThreads = () =>
  !window.crossOriginIsolated && Boolean(navigator.serviceWorker?.controller);

export function EnableThreads() {
  const available = useSyncExternalStore(
    subscribe,
    reloadUnlocksThreads,
    () => false,
  );
  if (!available) return null;
  return (
    <Button
      size="sm"
      variant="secondary"
      onClick={() => window.location.reload()}
    >
      Tải lại trang để bật đa luồng
    </Button>
  );
}
