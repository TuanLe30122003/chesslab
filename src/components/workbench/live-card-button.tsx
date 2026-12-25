"use client";

import { useSyncExternalStore } from "react";
import { isNativeApp } from "@/lib/native-app";
import { MediaCardButton } from "./media-card-button";
import { NativeCardButton } from "./native-card-button";

const never = () => () => undefined;

export function LiveCardButton() {
  const native = useSyncExternalStore(never, isNativeApp, () => false);
  return native ? <NativeCardButton /> : <MediaCardButton />;
}
