import type { StudyPayload } from "@/server/schemas";
import { playUci } from "../chess/position";
import {
  createTree,
  emptyAnnotation,
  ROOT_ID,
  type MoveTree,
  type TreeNode,
} from "./tree";
import type { WorkbenchContent } from "./workbench-store";

export function toStudyPayload({
  tree,
  current,
  orientation,
  variations,
}: WorkbenchContent): StudyPayload {
  const nodes: StudyPayload["nodes"] = [];
  const visit = (id: string, order: number) => {
    const { parent, move, comment, glyph, arrows, squares, children } =
      tree.nodes[id];
    nodes.push({
      id,
      parent,
      order,
      uci: move?.uci ?? null,
      comment,
      glyph,
      arrows,
      squares,
    });
    children.forEach(visit);
  };
  visit(tree.root, 0);
  return {
    startFen: tree.nodes[tree.root].fen,
    orientation,
    current,
    nextId: tree.nextId,
    nodes,
    variations,
  };
}

export function fromStudyPayload(payload: StudyPayload): WorkbenchContent {
  const start = createTree(payload.startFen);
  const nodes: Record<string, TreeNode> = { ...start.nodes };
  const byParent = new Map<string, StudyPayload["nodes"]>();
  for (const node of payload.nodes) {
    if (node.parent === null) {
      const { comment, glyph, arrows, squares } = node;
      nodes[ROOT_ID] = { ...nodes[ROOT_ID], comment, glyph, arrows, squares };
      continue;
    }
    const siblings = byParent.get(node.parent);
    if (siblings) siblings.push(node);
    else byParent.set(node.parent, [node]);
  }

  const queue = [ROOT_ID];
  for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
    const parent = nodes[id];
    const children = (byParent.get(id) ?? []).sort((a, b) => a.order - b.order);
    const accepted: string[] = [];
    for (const child of children) {
      const move = child.uci ? playUci(parent.fen, child.uci) : null;
      if (!move || nodes[child.id]) continue;
      const { comment, glyph, arrows, squares } = child;
      nodes[child.id] = {
        ...emptyAnnotation(),
        id: child.id,
        parent: id,
        move,
        fen: move.fen,
        children: [],
        comment,
        glyph,
        arrows,
        squares,
      };
      accepted.push(child.id);
      queue.push(child.id);
    }
    nodes[id] = { ...nodes[id], children: accepted };
  }

  const highest = Math.max(...Object.keys(nodes).map(Number));
  const tree: MoveTree = {
    nodes,
    root: ROOT_ID,
    nextId: Math.max(payload.nextId, highest + 1),
  };
  return {
    tree,
    current: nodes[payload.current] ? payload.current : ROOT_ID,
    orientation: payload.orientation,
    variations: payload.variations.filter(({ nodeId }) => nodes[nodeId]),
  };
}
