import { START_FEN, type PlayedMove } from "../chess/position";

export const GLYPHS = ["!!", "!", "!?", "?!", "?", "??"] as const;
export type Glyph = (typeof GLYPHS)[number];

export const MARK_COLORS = ["green", "red", "yellow", "blue"] as const;
export type MarkColor = (typeof MARK_COLORS)[number];

export interface ArrowMark {
  from: string;
  to: string;
  color: MarkColor;
}

export interface Annotation {
  comment: string;
  glyph: Glyph | null;
  arrows: ArrowMark[];
  squares: Record<string, MarkColor>;
}

export interface TreeNode extends Annotation {
  id: string;
  parent: string | null;
  move: PlayedMove | null;
  fen: string;
  children: string[];
}

export interface MoveTree {
  nodes: Record<string, TreeNode>;
  root: string;
  nextId: number;
}

export const ROOT_ID = "0";

export const emptyAnnotation = (): Annotation => ({
  comment: "",
  glyph: null,
  arrows: [],
  squares: {},
});

export const isAnnotated = (node: Annotation) =>
  node.comment !== "" ||
  node.glyph !== null ||
  node.arrows.length > 0 ||
  Object.keys(node.squares).length > 0;

export const createTree = (fen = START_FEN): MoveTree => ({
  nodes: {
    [ROOT_ID]: {
      id: ROOT_ID,
      parent: null,
      move: null,
      fen,
      children: [],
      ...emptyAnnotation(),
    },
  },
  root: ROOT_ID,
  nextId: 1,
});

export function addMove(
  tree: MoveTree,
  parentId: string,
  move: PlayedMove,
): { tree: MoveTree; id: string } {
  const parent = tree.nodes[parentId];
  const existing = parent.children.find(
    (child) => tree.nodes[child].move?.uci === move.uci,
  );
  if (existing) return { tree, id: existing };

  const id = String(tree.nextId);
  return {
    id,
    tree: {
      ...tree,
      nextId: tree.nextId + 1,
      nodes: {
        ...tree.nodes,
        [parentId]: { ...parent, children: [...parent.children, id] },
        [id]: {
          id,
          parent: parentId,
          move,
          fen: move.fen,
          children: [],
          ...emptyAnnotation(),
        },
      },
    },
  };
}

export const addLine = (
  tree: MoveTree,
  parentId: string,
  moves: PlayedMove[],
): { tree: MoveTree; id: string } =>
  moves.reduce((state, move) => addMove(state.tree, state.id, move), {
    tree,
    id: parentId,
  });

export function annotate(
  tree: MoveTree,
  id: string,
  patch: Partial<Annotation>,
): MoveTree {
  const node = tree.nodes[id];
  if (!node) return tree;
  return { ...tree, nodes: { ...tree.nodes, [id]: { ...node, ...patch } } };
}

export function pathTo(tree: MoveTree, id: string): TreeNode[] {
  const path: TreeNode[] = [];
  let node: TreeNode | undefined = tree.nodes[id];
  while (node) {
    path.push(node);
    node = node.parent === null ? undefined : tree.nodes[node.parent];
  }
  return path.reverse();
}

export function leafFrom(tree: MoveTree, id: string): string {
  let node = tree.nodes[id];
  while (node.children.length > 0) node = tree.nodes[node.children[0]];
  return node.id;
}

export const mainline = (tree: MoveTree): TreeNode[] =>
  pathTo(tree, leafFrom(tree, tree.root));

export function isMainline(tree: MoveTree, id: string): boolean {
  let node = tree.nodes[id];
  while (node.parent !== null) {
    if (tree.nodes[node.parent].children[0] !== node.id) return false;
    node = tree.nodes[node.parent];
  }
  return true;
}

export function removeBranch(
  tree: MoveTree,
  id: string,
): { tree: MoveTree; id: string } {
  const node = tree.nodes[id];
  if (!node || node.parent === null) return { tree, id };
  const nodes = { ...tree.nodes };
  const queue = [id];
  while (queue.length > 0) {
    const key = queue.pop() as string;
    queue.push(...nodes[key].children);
    delete nodes[key];
  }
  const parent = nodes[node.parent];
  nodes[parent.id] = {
    ...parent,
    children: parent.children.filter((child) => child !== id),
  };
  return { tree: { ...tree, nodes }, id: parent.id };
}

export function promoteBranch(tree: MoveTree, id: string): MoveTree {
  const nodes = { ...tree.nodes };
  let node = nodes[id];
  while (node && node.parent !== null) {
    const parent = nodes[node.parent];
    const current = node.id;
    if (parent.children[0] !== current) {
      nodes[parent.id] = {
        ...parent,
        children: [
          current,
          ...parent.children.filter((child) => child !== current),
        ],
      };
    }
    node = nodes[parent.id];
  }
  return { ...tree, nodes };
}
