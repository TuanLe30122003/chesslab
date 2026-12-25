import { create } from "zustand";
import type { MarkColor } from "./tree";

export const usePen = create<{ pen: MarkColor | null }>(() => ({ pen: null }));

export const setPen = (pen: MarkColor | null) => usePen.setState({ pen });
