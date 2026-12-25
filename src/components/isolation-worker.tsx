"use client";

import { useEffect } from "react";
import { asset } from "@/lib/site";

export function IsolationWorker() {
  useEffect(() => {
    if (!window.isSecureContext) return;
    navigator.serviceWorker
      ?.register(asset("/isolation-worker.js"))
      .catch(() => undefined);
  }, []);
  return null;
}
