"use client";

import { useEffect } from "react";
import { prepareOffline, watchInstall } from "@/lib/offline/offline";

export function OfflineWorker() {
  useEffect(() => {
    const stop = watchInstall();
    void prepareOffline();
    return stop;
  }, []);
  return null;
}
