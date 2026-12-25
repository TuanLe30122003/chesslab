import { Chess } from "chess.js";
import {
  moveNumberLabel,
  START_FEN,
  toPlayedMove,
  validateFen,
} from "../chess/position";
import {
  addMove,
  annotate,
  createTree,
  type Annotation,
  type ArrowMark,
  type Glyph,
  type MarkColor,
  type MoveTree,
  type TreeNode,
} from "./tree";

const NAG_TO_GLYPH: Record<string, Glyph> = {
  $1: "!",
  $2: "?",
  $3: "!!",
  $4: "??",
  $5: "!?",
  $6: "?!",
};

const GLYPH_TO_NAG = Object.fromEntries(
  Object.entries(NAG_TO_GLYPH).map(([nag, glyph]) => [glyph, nag]),
) as Record<Glyph, string>;

const LETTER_TO_COLOR: Record<string, MarkColor> = {
  G: "green",
  R: "red",
  Y: "yellow",
  B: "blue",
};

const COLOR_TO_LETTER: Record<MarkColor, string> = {
  green: "G",
  red: "R",
  yellow: "Y",
  blue: "B",
};

const TOKEN =
  /\{([^}]*)\}|;([^\n]*)|(\()|(\))|(\$\d+)|(1-0|0-1|1\/2-1\/2|\*)|(\d+\s*\.+)|([^\s(){};$]+)/g;

const RESULTS = new Set(["1-0", "0-1", "1/2-1/2"]);

export class PgnError extends Error {}

function parseComment(raw: string): Partial<Annotation> {
  const arrows: ArrowMark[] = [];
  const squares: Record<string, MarkColor> = {};
  const comment = raw
    .replace(/\[%cal\s+([^\]]*)\]/g, (_, list: string) => {
      for (const item of list.split(",")) {
        const match = /^([GRYB])([a-h][1-8])([a-h][1-8])$/.exec(item.trim());
        if (match) {
          arrows.push({
            color: LETTER_TO_COLOR[match[1]],
            from: match[2],
            to: match[3],
          });
        }
      }
      return "";
    })
    .replace(/\[%csl\s+([^\]]*)\]/g, (_, list: string) => {
      for (const item of list.split(",")) {
        const match = /^([GRYB])([a-h][1-8])$/.exec(item.trim());
        if (match) squares[match[2]] = LETTER_TO_COLOR[match[1]];
      }
      return "";
    })
    .replace(/\[%[^\]]*\]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return { comment, arrows, squares };
}

function mergeComment(node: TreeNode, raw: string): Partial<Annotation> {
  const parsed = parseComment(raw);
  return {
    comment: [node.comment, parsed.comment].filter(Boolean).join(" "),
    arrows: [...node.arrows, ...(parsed.arrows ?? [])],
    squares: { ...node.squares, ...parsed.squares },
  };
}

export interface ParsedPgn {
  tree: MoveTree;
  headers: Record<string, string>;
}

export function parsePgn(input: string): ParsedPgn {
  const headers: Record<string, string> = {};
  const body = input.replace(
    /^\s*\[(\w+)\s+"((?:[^"\\]|\\.)*)"\]\s*$/gm,
    (_, name: string, value: string) => {
      headers[name] = value.replace(/\\(.)/g, "$1");
      return "";
    },
  );

  const start = headers.FEN ? validateFen(headers.FEN) : START_FEN;
  if (!start) throw new PgnError("FEN trong PGN không hợp lệ");

  let tree = createTree(start);
  let current = tree.root;
  let moveCount = 0;
  const stack: string[] = [];

  for (const match of body.matchAll(TOKEN)) {
    const [, braces, semicolon, open, close, nag, result, number, word] = match;
    const comment = braces ?? semicolon;
    if (comment !== undefined) {
      tree = annotate(tree, current, mergeComment(tree.nodes[current], comment));
    } else if (open) {
      const parent = tree.nodes[current].parent;
      if (parent === null) throw new PgnError("Biến thể đặt sai vị trí");
      stack.push(current);
      current = parent;
    } else if (close) {
      const previous = stack.pop();
      if (previous === undefined) throw new PgnError("Thừa dấu đóng ngoặc");
      current = previous;
    } else if (nag) {
      const glyph = NAG_TO_GLYPH[nag];
      if (glyph) tree = annotate(tree, current, { glyph });
    } else if (result) {
      if (stack.length === 0) break;
    } else if (word && !number) {
      const suffix = /(!!|\?\?|!\?|\?!|!|\?)$/.exec(word)?.[1] as
        | Glyph
        | undefined;
      const san = word.replace(/[!?]+$/, "").replace(/0/g, "O");
      if (!san || /^\.+$/.test(san)) continue;
      const chess = new Chess(tree.nodes[current].fen);
      let move;
      try {
        move = chess.move(san, { strict: false });
      } catch {
        const label = moveNumberLabel(tree.nodes[current].fen, true);
        throw new PgnError(`Nước ${label} ${word} không hợp lệ`);
      }
      const added = addMove(tree, current, toPlayedMove(move));
      tree = added.tree;
      current = added.id;
      moveCount += 1;
      if (suffix) tree = annotate(tree, current, { glyph: suffix });
    }
  }

  if (stack.length > 0) throw new PgnError("Thiếu dấu đóng ngoặc");
  if (moveCount === 0 && !headers.FEN) {
    throw new PgnError("Không tìm thấy nước đi nào trong PGN");
  }
  return { tree, headers };
}

function commentText(node: Annotation): string {
  const marks: string[] = [];
  const squares = Object.entries(node.squares);
  if (squares.length > 0) {
    marks.push(
      `[%csl ${squares
        .map(([square, color]) => `${COLOR_TO_LETTER[color]}${square}`)
        .join(",")}]`,
    );
  }
  if (node.arrows.length > 0) {
    marks.push(
      `[%cal ${node.arrows
        .map(({ from, to, color }) => `${COLOR_TO_LETTER[color]}${from}${to}`)
        .join(",")}]`,
    );
  }
  const text = [...marks, node.comment.replace(/[{}]/g, "")]
    .filter(Boolean)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  return text ? `{ ${text} }` : "";
}

function writeMoves(tree: MoveTree): string {
  const parts: string[] = [];
  const root = tree.nodes[tree.root];
  const intro = commentText(root);
  if (intro) parts.push(intro);

  const writeMove = (node: TreeNode, forceNumber: boolean): boolean => {
    const parent = tree.nodes[node.parent as string];
    const number = moveNumberLabel(parent.fen, forceNumber);
    if (number) parts.push(number);
    parts.push(node.move?.san ?? "");
    if (node.glyph) parts.push(GLYPH_TO_NAG[node.glyph]);
    const comment = commentText(node);
    if (comment) parts.push(comment);
    return comment !== "";
  };

  const writeFrom = (startId: string, forceStart: boolean) => {
    let id: string | undefined = startId;
    let force = forceStart;
    while (id) {
      const parent: TreeNode = tree.nodes[id];
      const [main, ...others]: string[] = parent.children;
      if (!main) return;
      force = writeMove(tree.nodes[main], force);
      for (const other of others) {
        parts.push("(");
        const interrupted = writeMove(tree.nodes[other], true);
        writeFrom(other, interrupted);
        parts.push(")");
        force = true;
      }
      id = main;
    }
  };

  writeFrom(tree.root, true);
  return parts.join(" ").replace(/\( /g, "(").replace(/ \)/g, ")");
}

const escapeHeader = (value: string) => value.replace(/["\\]/g, "\\$&");

export function writePgn(
  tree: MoveTree,
  headers: Record<string, string> = {},
): string {
  const start = tree.nodes[tree.root].fen;
  const result = RESULTS.has(headers.Result) ? headers.Result : "*";
  const all: Record<string, string> = {
    Event: "ChessLab",
    ...headers,
    Result: result,
    ...(start === START_FEN ? {} : { SetUp: "1", FEN: start }),
  };
  const head = Object.entries(all)
    .map(([name, value]) => `[${name} "${escapeHeader(value)}"]`)
    .join("\n");
  const moves = writeMoves(tree);
  return `${head}\n\n${[moves, result].filter(Boolean).join(" ")}\n`;
}
