import { lineFromSans } from "../chess/notation";
import { START_FEN, validateFen } from "../chess/position";
import { parsePgn, writePgn } from "./pgn";
import { createTree, mainline } from "./tree";
import { createWorkbenchStore } from "./workbench-store";

const STORAGE_KEY = "chesslab-analysis";
const SAVE_DELAY = 500;

export const analysisStore = createWorkbenchStore();

let restored = false;
let saveWaiting: () => void = () => undefined;

export const saveAnalysisNow = () => saveWaiting();

export function restoreAnalysis() {
  if (restored) return;
  restored = true;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const { pgn, orientation } = JSON.parse(saved) as {
        pgn: string;
        orientation: "white" | "black";
      };
      const { tree } = parsePgn(pgn);
      const line = mainline(tree);
      analysisStore
        .getState()
        .load({ tree, orientation, current: line[line.length - 1].id });
      analysisStore.setState({ past: [], future: [] });
    }
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
}

export function startAnalysisSession() {
  restoreAnalysis();
  let timer: ReturnType<typeof setTimeout> | null = null;
  const save = () => {
    timer = null;
    const { tree, orientation } = analysisStore.getState();
    const root = tree.nodes[tree.root];
    if (root.children.length === 0 && root.fen === START_FEN) {
      localStorage.removeItem(STORAGE_KEY);
      return;
    }
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ pgn: writePgn(tree), orientation }),
    );
  };
  const unsubscribe = analysisStore.subscribe((state, previous) => {
    if (
      state.tree === previous.tree &&
      state.orientation === previous.orientation
    ) {
      return;
    }
    if (timer) clearTimeout(timer);
    timer = setTimeout(save, SAVE_DELAY);
  });
  const flush = () => {
    if (!timer) return;
    clearTimeout(timer);
    save();
  };
  const onHide = () => {
    if (document.visibilityState === "hidden") flush();
  };
  save();
  saveWaiting = flush;
  document.addEventListener("visibilitychange", onHide);
  window.addEventListener("pagehide", flush);
  return () => {
    unsubscribe();
    document.removeEventListener("visibilitychange", onHide);
    window.removeEventListener("pagehide", flush);
    flush();
    if (saveWaiting === flush) saveWaiting = () => undefined;
  };
}

export function openInAnalysis(params: {
  moves: string | null;
  fen: string | null;
  side: string | null;
}): boolean {
  restored = true;
  const store = analysisStore.getState();
  const orientation = params.side === "black" ? "black" : "white";
  if (params.moves) {
    try {
      store.loadMoves(lineFromSans(params.moves));
      analysisStore.setState({ orientation });
      return true;
    } catch {
      return false;
    }
  }
  const fen = params.fen ? validateFen(params.fen) : null;
  if (!fen) return false;
  store.load({ tree: createTree(fen), orientation });
  return true;
}
