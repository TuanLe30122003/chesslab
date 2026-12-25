import { create } from "zustand";
import { isNativeApp } from "../native-app";
import { asset } from "../site";

const WANTED_KEY = "chesslab-offline";
const PARALLEL = 6;

type Platform = "ios" | "android" | "other";
type Phase = "checking" | "unsupported" | "core" | "downloading" | "complete";

interface InstallPrompt extends Event {
  prompt(): Promise<unknown>;
}

interface OfflineIndex {
  version: string;
  megabytes: number;
  openings: string[];
}

interface OfflineState {
  phase: Phase;
  platform: Platform;
  standalone: boolean;
  prompt: InstallPrompt | null;
  index: OfflineIndex | null;
  progress: number;
  failed: boolean;
}

export const useOffline = create<OfflineState>(() => ({
  phase: "checking",
  platform: "other",
  standalone: false,
  prompt: null,
  index: null,
  progress: 0,
  failed: false,
}));

const openingsCache = ({ version }: OfflineIndex) =>
  `chesslab-openings-${version}`;

function detectPlatform(): Platform {
  const { userAgent, maxTouchPoints } = navigator;
  if (/iPhone|iPad|iPod/.test(userAgent)) return "ios";
  if (/Macintosh/.test(userAgent) && maxTouchPoints > 1) return "ios";
  return /Android/.test(userAgent) ? "android" : "other";
}

const settled = (worker: ServiceWorker) =>
  new Promise<void>((resolve) => {
    const check = () => {
      if (worker.state !== "installing") resolve();
    };
    worker.addEventListener("statechange", check);
    check();
  });

async function register() {
  const registration = await navigator.serviceWorker.register(
    asset("/worker.js"),
  );
  await registration.update().catch(() => undefined);
  if (registration.installing) await settled(registration.installing);
}

async function readIndex(): Promise<OfflineIndex> {
  const response = await fetch(asset("/offline.json"), { cache: "no-cache" });
  if (!response.ok) throw new Error(`offline.json: ${response.status}`);
  return response.json();
}

async function missingOpenings(index: OfflineIndex): Promise<string[]> {
  const cache = await caches.open(openingsCache(index));
  const present = new Set(
    (await cache.keys()).map(({ url }) => new URL(url).pathname),
  );
  return index.openings.filter((path) => !present.has(path));
}

export async function downloadOpenings() {
  const { index, phase } = useOffline.getState();
  if (!index || phase !== "core") return;
  localStorage.setItem(WANTED_KEY, "1");
  useOffline.setState({ phase: "downloading", failed: false });
  void navigator.storage?.persist?.();
  try {
    const cache = await caches.open(openingsCache(index));
    const queue = await missingOpenings(index);
    const total = index.openings.length;
    let done = total - queue.length;
    const work = async () => {
      for (let path = queue.shift(); path; path = queue.shift()) {
        await cache.add(new Request(path, { cache: "no-cache" }));
        done += 1;
        useOffline.setState({ progress: done / total });
      }
    };
    await Promise.all(Array.from({ length: PARALLEL }, work));
    useOffline.setState({ phase: "complete" });
  } catch {
    useOffline.setState({ phase: "core", failed: true });
  }
}

const wantsOpenings = () =>
  useOffline.getState().standalone || localStorage.getItem(WANTED_KEY) === "1";

export async function prepareOffline() {
  if (!window.isSecureContext || !("serviceWorker" in navigator)) {
    useOffline.setState({ phase: "unsupported" });
    return;
  }
  try {
    await register();
    const index = await readIndex();
    const core = await caches.match(asset("/"), {
      cacheName: `chesslab-core-${index.version}`,
      ignoreVary: true,
    });
    if (!core) throw new Error("core files are not saved");
    const complete = (await missingOpenings(index)).length === 0;
    useOffline.setState({ index, phase: complete ? "complete" : "core" });
  } catch {
    useOffline.setState({ phase: "unsupported" });
    return;
  }
  if (navigator.onLine && wantsOpenings()) await downloadOpenings();
}

export function watchInstall(): () => void {
  useOffline.setState({
    platform: detectPlatform(),
    standalone:
      isNativeApp() ||
      window.matchMedia("(display-mode: standalone)").matches,
  });
  const offer = (event: Event) => {
    event.preventDefault();
    useOffline.setState({ prompt: event as InstallPrompt });
  };
  const installed = () => useOffline.setState({ prompt: null });
  const resume = () => {
    if (wantsOpenings()) void downloadOpenings();
  };
  window.addEventListener("beforeinstallprompt", offer);
  window.addEventListener("appinstalled", installed);
  window.addEventListener("online", resume);
  return () => {
    window.removeEventListener("beforeinstallprompt", offer);
    window.removeEventListener("appinstalled", installed);
    window.removeEventListener("online", resume);
  };
}

export async function install() {
  const { prompt } = useOffline.getState();
  if (!prompt) return;
  useOffline.setState({ prompt: null });
  await prompt.prompt();
}
