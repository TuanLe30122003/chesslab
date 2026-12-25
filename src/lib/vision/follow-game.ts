import { Chess } from "chess.js";
import {
  addLine,
  createTree,
  pathTo,
  type MoveTree,
  type TreeNode,
} from "../analysis/tree";
import type { WorkbenchStore } from "../analysis/workbench-store";
import { lineFromSans } from "../chess/notation";
import {
  START_FEN,
  toPlayedMove,
  turnOf,
  type PlayedMove,
  type Side,
} from "../chess/position";
import type { OpeningBook } from "../openings/book";
import {
  checkedFen,
  EMPTY,
  other,
  positionFen,
  squareAt,
  squaresOf,
} from "./position";
import type { BoardReading } from "./read-board";

type Goal = Pick<BoardReading, "squares" | "turn" | "lit">;

const FROM_START = 8;
const FROM_END = 6;
const FROM_ELSEWHERE = 4;
const MOST_NODES = 60;
const MOST_LINES = 64;
const MOST_POSITIONS = 600;

const isWhite = (piece: string) => piece !== EMPTY && piece < "a";

const castles = (squares: string, goal: string, king: string, home: number) =>
  squares[home] === king &&
  goal[home] !== king &&
  (goal[home + 2] === king || goal[home - 2] === king)
    ? 1
    : 0;

function outOfReach(squares: string, goal: string, turn: Side, plies: number) {
  const first = Math.ceil(plies / 2);
  const white = turn === "white" ? first : plies - first;
  const black = plies - white;
  let whiteDue = 0;
  let blackDue = 0;
  let whiteLost = 0;
  let blackLost = 0;
  for (let index = 0; index < 64; index++) {
    const now = squares[index];
    const then = goal[index];
    if (now === then) continue;
    if (now !== EMPTY) {
      if (isWhite(now)) whiteLost++;
      else blackLost++;
    }
    if (then !== EMPTY) {
      if (isWhite(then)) {
        whiteDue++;
        whiteLost--;
      } else {
        blackDue++;
        blackLost--;
      }
    }
  }
  return (
    whiteDue > white + castles(squares, goal, "K", 60) ||
    blackDue > black + castles(squares, goal, "k", 4) ||
    whiteLost < 0 ||
    blackLost < 0 ||
    whiteLost > black ||
    blackLost > white
  );
}

export function linesBetween(
  fen: string,
  goal: Goal,
  limit: number,
): PlayedMove[][] {
  const start = squaresOf(fen);
  if (start === goal.squares) return [];
  const found: PlayedMove[][] = [];
  const line: PlayedMove[] = [];
  const dead = new Set<string>();
  let rest = MOST_POSITIONS;

  const dig = (from: string, plies: number) => {
    const key = `${plies} ${from.split(" ", 4).join(" ")}`;
    if (dead.has(key) || rest <= 0) return;
    rest--;
    const before = found.length;
    for (const move of new Chess(from).moves({ verbose: true })) {
      if (found.length >= MOST_LINES) return;
      const squares = squaresOf(move.after);
      if (plies === 1 && squares !== goal.squares) continue;
      if (outOfReach(squares, goal.squares, turnOf(move.after), plies - 1)) {
        continue;
      }
      line.push(toPlayedMove(move));
      if (plies === 1) found.push([...line]);
      else dig(move.after, plies - 1);
      line.pop();
    }
    if (found.length === before) dead.add(key);
  };

  const mover = turnOf(fen);
  for (let plies = 1; plies <= limit && found.length === 0; plies++) {
    const turn = plies % 2 ? other(mover) : mover;
    if (goal.turn && goal.turn !== turn) continue;
    if (outOfReach(start, goal.squares, mover, plies)) continue;
    dig(fen, plies);
  }
  return found;
}

function likeliest(
  lines: PlayedMove[][],
  { lit }: Goal,
  book: OpeningBook | null,
): PlayedMove[] | undefined {
  const matches = (line: PlayedMove[]) => {
    const { from, to, san } = line[line.length - 1];
    return (
      lit.includes(squareAt(from)) &&
      (lit.includes(squareAt(to)) || san.startsWith("O-O"))
    );
  };
  const common = (line: PlayedMove[]) =>
    line.reduce(
      (sum, { fen }) => sum + (book?.passingThrough(fen).length ?? 0),
      0,
    );
  const fitting = lines.filter(matches);
  const [first, ...rest] = (fitting.length > 0 ? fitting : lines).map(
    (line) => ({ line, uses: common(line) }),
  );
  return rest.reduce((a, b) => (b.uses > a.uses ? b : a), first)?.line;
}

function lineFromStart(goal: Goal, book: OpeningBook | null) {
  const [placement] = positionFen(goal.squares, "white").split(" ", 1);
  const known = (book?.linesTo(placement) ?? [])
    .map((sans) => lineFromSans(sans))
    .filter(
      (line) => !goal.turn || goal.turn === turnOf(line[line.length - 1].fen),
    );
  const searched = linesBetween(START_FEN, goal, FROM_START);
  return likeliest([...known, ...searched], goal, book);
}

export interface Placed {
  tree: MoveTree;
  current: string;
  from: string;
  moves: PlayedMove[];
  sameGame: boolean;
}

export function placeReading(
  { tree, leaf }: { tree: MoveTree; leaf: string },
  goal: Goal,
  book: OpeningBook | null,
): Placed | null {
  const line = pathTo(tree, leaf).reverse();
  const onLine = new Set(line.map((node) => node.id));
  const nodes = [
    ...line,
    ...Object.values(tree.nodes)
      .filter((node) => !onLine.has(node.id))
      .reverse(),
  ].slice(0, MOST_NODES);
  const untouched = nodes.length === 1 && nodes[0].fen === START_FEN;

  const shown = nodes.find(
    ({ fen }) =>
      squaresOf(fen) === goal.squares &&
      (!goal.turn || goal.turn === turnOf(fen)),
  );
  if (shown) {
    return {
      tree,
      current: shown.id,
      from: shown.fen,
      moves: [],
      sameGame: true,
    };
  }

  const isBase = (node: TreeNode) =>
    node.id !== tree.root || node.fen !== START_FEN;
  let best: { node: TreeNode; moves: PlayedMove[] } | null = null;
  for (const node of nodes.filter(isBase)) {
    const limit = best
      ? best.moves.length - 1
      : node.id === leaf
        ? FROM_END
        : FROM_ELSEWHERE;
    const moves = likeliest(linesBetween(node.fen, goal, limit), goal, book);
    if (moves) best = { node, moves };
  }
  if (best) {
    const added = addLine(tree, best.node.id, best.moves);
    return {
      tree: added.tree,
      current: added.id,
      from: best.node.fen,
      moves: best.moves,
      sameGame: true,
    };
  }

  const moves = lineFromStart(goal, book);
  if (!moves) return null;
  const fresh = untouched ? tree : createTree();
  const added = addLine(fresh, fresh.root, moves);
  return {
    tree: added.tree,
    current: added.id,
    from: START_FEN,
    moves,
    sameGame: untouched,
  };
}

export interface Opened {
  from: string;
  moves: PlayedMove[];
  followed: boolean;
}

export function openReading(
  store: WorkbenchStore,
  reading: BoardReading,
  book: OpeningBook | null,
): Opened | null {
  const { tree, leaf, variations, load, goTo } = store.getState();
  const { orientation, squares, turn, doubtful } = reading;
  const placed = placeReading({ tree, leaf }, reading, book);
  if (placed) {
    if (placed.tree === tree) {
      goTo(placed.current);
      store.setState({ orientation });
    } else {
      load({
        tree: placed.tree,
        current: placed.current,
        orientation,
        variations: placed.sameGame ? variations : [],
      });
    }
    return { from: placed.from, moves: placed.moves, followed: true };
  }
  const fen = turn && doubtful.length === 0 && checkedFen(squares, turn);
  if (!fen) return null;
  load({ tree: createTree(fen), orientation });
  return { from: fen, moves: [], followed: false };
}
