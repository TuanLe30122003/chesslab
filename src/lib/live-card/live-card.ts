import { create } from "zustand";
import { asset } from "../site";
import { BOARD_IMAGE_SIZE } from "./board-image";
import type { GameSummary } from "./summary";

const SAMPLE_RATE = 8000;
const SILENCE_SECONDS = 30;
const WAV_HEADER = 44;
const NEARLY_STILL = 0.001;

export interface LiveCard extends GameSummary {
  artwork: string;
  ply: number;
  total: number;
}

export const useLiveCard = create<{ pinned: boolean; playing: boolean }>(
  () => ({ pinned: false, playing: false }),
);

let audio: HTMLAudioElement | null = null;

function silence(): Blob {
  const samples = SAMPLE_RATE * SILENCE_SECONDS;
  const bytes = new Uint8Array(WAV_HEADER + samples).fill(128);
  const view = new DataView(bytes.buffer);
  const text = (offset: number, value: string) =>
    [...value].forEach((char, index) =>
      view.setUint8(offset + index, char.charCodeAt(0)),
    );
  text(0, "RIFF");
  view.setUint32(4, WAV_HEADER - 8 + samples, true);
  text(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true);
  text(36, "data");
  view.setUint32(40, samples, true);
  return new Blob([bytes], { type: "audio/wav" });
}

function createAudio(): HTMLAudioElement {
  const element = new Audio(URL.createObjectURL(silence()));
  element.loop = true;
  const follow = () => {
    if (audio === element) useLiveCard.setState({ playing: !element.paused });
  };
  element.addEventListener("play", follow);
  element.addEventListener("pause", follow);
  return element;
}

export function unpinLiveCard() {
  if (audio) {
    const element = audio;
    const source = element.src;
    audio = null;
    element.pause();
    element.removeAttribute("src");
    element.load();
    URL.revokeObjectURL(source);
  }
  if ("mediaSession" in navigator) navigator.mediaSession.metadata = null;
  useLiveCard.setState({ pinned: false, playing: false });
}

export async function pinLiveCard() {
  audio ??= createAudio();
  useLiveCard.setState({ pinned: true });
  try {
    await audio.play();
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") return;
    unpinLiveCard();
    throw error;
  }
}

export function showLiveCard({
  title,
  artist,
  album,
  artwork,
  ply,
  total,
}: LiveCard) {
  const { mediaSession } = navigator;
  mediaSession.metadata = new MediaMetadata({
    title,
    artist,
    album,
    artwork: [
      {
        src: artwork,
        sizes: `${BOARD_IMAGE_SIZE}x${BOARD_IMAGE_SIZE}`,
        type: "image/png",
      },
      {
        src: asset("/icons/icon-192.png"),
        sizes: "192x192",
        type: "image/png",
      },
    ],
  });
  mediaSession.setPositionState({
    duration: Math.max(1, total),
    position: ply,
    playbackRate: NEARLY_STILL,
  });
}

export function handleLiveCardSteps(step: (offset: number) => void) {
  const { mediaSession } = navigator;
  mediaSession.setActionHandler("previoustrack", () => step(-1));
  mediaSession.setActionHandler("nexttrack", () => step(1));
  return () => {
    mediaSession.setActionHandler("previoustrack", null);
    mediaSession.setActionHandler("nexttrack", null);
  };
}
