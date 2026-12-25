import { createStore } from "zustand/vanilla";
import {
  playMove,
  playUci,
  type PlayedMove,
  type PromotionPiece,
  type Side,
} from "../chess/position";
import {
  addLine,
  annotate,
  createTree,
  leafFrom,
  pathTo,
  promoteBranch,
  removeBranch,
  type Annotation,
  type ArrowMark,
  type MarkColor,
  type MoveTree,
} from "./tree";

export interface NamedVariation {
  name: string;
  nodeId: string;
}

export interface WorkbenchContent {
  tree: MoveTree;
  current: string;
  orientation: Side;
  variations: NamedVariation[];
}

interface Snapshot {
  tree: MoveTree;
  current: string;
  leaf: string;
  variations: NamedVariation[];
}

export interface WorkbenchState extends WorkbenchContent {
  leaf: string;
  past: Snapshot[];
  future: Snapshot[];
  play: (from: string, to: string, promotion?: PromotionPiece) => boolean;
  playUciLine: (ucis: string[]) => void;
  goTo: (id: string) => void;
  goToPly: (ply: number) => void;
  step: (offset: number) => void;
  first: () => void;
  last: () => void;
  sibling: (offset: number) => void;
  backToMainline: () => void;
  flip: () => void;
  load: (content: Partial<WorkbenchContent> & { tree: MoveTree }) => void;
  loadMoves: (moves: PlayedMove[]) => void;
  reset: () => void;
  annotate: (patch: Partial<Annotation>, id?: string) => void;
  toggleArrow: (arrow: ArrowMark) => void;
  toggleSquare: (square: string, color: MarkColor) => void;
  clearMarks: () => void;
  remove: (id: string) => void;
  promote: (id: string) => void;
  nameVariation: (name: string) => void;
  forgetVariation: (nodeId: string) => void;
  undo: () => void;
  redo: () => void;
}

const HISTORY_LIMIT = 200;

export function createWorkbenchStore(initial?: Partial<WorkbenchContent>) {
  const tree = initial?.tree ?? createTree();
  const current =
    initial?.current && tree.nodes[initial.current]
      ? initial.current
      : tree.root;

  return createStore<WorkbenchState>()((set, get) => {
    const snapshot = (): Snapshot => {
      const { tree, current, leaf, variations } = get();
      return { tree, current, leaf, variations };
    };

    const commit = (next: Partial<Snapshot>) => {
      const before = snapshot();
      set({
        ...next,
        past: [...get().past.slice(-HISTORY_LIMIT + 1), before],
        future: [],
      });
    };

    const line = () => pathTo(get().tree, get().leaf);

    const moveTo = (id: string) => {
      const { tree, leaf } = get();
      if (!tree.nodes[id]) return;
      const keepsLeaf = pathTo(tree, leaf).some((node) => node.id === id);
      set({ current: id, leaf: keepsLeaf ? leaf : leafFrom(tree, id) });
    };

    const append = (moves: PlayedMove[]) => {
      const { tree, current } = get();
      const added = addLine(tree, current, moves);
      if (added.tree === tree) {
        moveTo(added.id);
        return;
      }
      commit({
        tree: added.tree,
        current: added.id,
        leaf: leafFrom(added.tree, added.id),
      });
    };

    const replace = (content: Partial<WorkbenchContent> & { tree: MoveTree }) => {
      const target =
        content.current && content.tree.nodes[content.current]
          ? content.current
          : content.tree.root;
      commit({
        tree: content.tree,
        current: target,
        leaf: leafFrom(content.tree, target),
        variations: content.variations ?? [],
      });
      if (content.orientation) set({ orientation: content.orientation });
    };

    return {
      tree,
      current,
      leaf: leafFrom(tree, current),
      orientation: initial?.orientation ?? "white",
      variations: initial?.variations ?? [],
      past: [],
      future: [],

      play: (from, to, promotion) => {
        const { tree, current } = get();
        const move = playMove(tree.nodes[current].fen, from, to, promotion);
        if (!move) return false;
        append([move]);
        return true;
      },

      playUciLine: (ucis) => {
        const { tree, current } = get();
        let fen = tree.nodes[current].fen;
        const moves: PlayedMove[] = [];
        for (const uci of ucis) {
          const move = playUci(fen, uci);
          if (!move) break;
          moves.push(move);
          fen = move.fen;
        }
        if (moves.length > 0) append(moves);
      },

      goTo: moveTo,

      goToPly: (ply) => {
        const node = line()[ply];
        if (node) set({ current: node.id });
      },

      step: (offset) => {
        const nodes = line();
        const index = nodes.findIndex((node) => node.id === get().current);
        const target = nodes[index + offset];
        if (target) set({ current: target.id });
      },

      first: () => set({ current: get().tree.root }),
      last: () => set({ current: get().leaf }),

      sibling: (offset) => {
        const { tree, current } = get();
        const node = tree.nodes[current];
        if (node.parent === null) return;
        const siblings = tree.nodes[node.parent].children;
        const target =
          siblings[
            (siblings.indexOf(current) + offset + siblings.length) %
              siblings.length
          ];
        if (target !== current) moveTo(target);
      },

      backToMainline: () => {
        const { tree, current } = get();
        const main = new Set(
          pathTo(tree, leafFrom(tree, tree.root)).map((node) => node.id),
        );
        const joint = pathTo(tree, current)
          .reverse()
          .find((node) => main.has(node.id));
        set({
          current: joint?.id ?? tree.root,
          leaf: leafFrom(tree, tree.root),
        });
      },

      flip: () =>
        set({ orientation: get().orientation === "white" ? "black" : "white" }),

      load: replace,

      loadMoves: (moves) => {
        const start = createTree();
        const added = addLine(start, start.root, moves);
        replace({ tree: added.tree, current: added.id });
      },

      reset: () => replace({ tree: createTree() }),

      annotate: (patch, id = get().current) => {
        const { tree } = get();
        if (tree.nodes[id]) commit({ tree: annotate(tree, id, patch) });
      },

      toggleArrow: (arrow) => {
        const { tree, current } = get();
        const { arrows } = tree.nodes[current];
        const rest = arrows.filter(
          ({ from, to }) => from !== arrow.from || to !== arrow.to,
        );
        const same = arrows.some(
          ({ from, to, color }) =>
            from === arrow.from && to === arrow.to && color === arrow.color,
        );
        commit({
          tree: annotate(tree, current, {
            arrows: same ? rest : [...rest, arrow],
          }),
        });
      },

      toggleSquare: (square, color) => {
        const { tree, current } = get();
        const { [square]: existing, ...rest } = tree.nodes[current].squares;
        commit({
          tree: annotate(tree, current, {
            squares: existing === color ? rest : { ...rest, [square]: color },
          }),
        });
      },

      clearMarks: () => {
        const { tree, current } = get();
        const node = tree.nodes[current];
        if (node.arrows.length === 0 && Object.keys(node.squares).length === 0) {
          return;
        }
        commit({ tree: annotate(tree, current, { arrows: [], squares: {} }) });
      },

      remove: (id) => {
        const state = get();
        const removed = removeBranch(state.tree, id);
        if (removed.tree === state.tree) return;
        const current = removed.tree.nodes[state.current]
          ? state.current
          : removed.id;
        const leaf = removed.tree.nodes[state.leaf]
          ? state.leaf
          : leafFrom(removed.tree, current);
        commit({
          tree: removed.tree,
          current,
          leaf,
          variations: state.variations.filter(
            ({ nodeId }) => removed.tree.nodes[nodeId],
          ),
        });
      },

      promote: (id) => commit({ tree: promoteBranch(get().tree, id) }),

      nameVariation: (name) => {
        const { variations, current } = get();
        set({
          variations: [
            ...variations.filter(({ nodeId }) => nodeId !== current),
            { name, nodeId: current },
          ],
        });
      },

      forgetVariation: (nodeId) =>
        set({
          variations: get().variations.filter((item) => item.nodeId !== nodeId),
        }),

      undo: () => {
        const { past, future } = get();
        const previous = past[past.length - 1];
        if (!previous) return;
        set({
          ...previous,
          past: past.slice(0, -1),
          future: [snapshot(), ...future],
        });
      },

      redo: () => {
        const { past, future } = get();
        const [next, ...rest] = future;
        if (!next) return;
        set({ ...next, past: [...past, snapshot()], future: rest });
      },
    };
  });
}

export type WorkbenchStore = ReturnType<typeof createWorkbenchStore>;
