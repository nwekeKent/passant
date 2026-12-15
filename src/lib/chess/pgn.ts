import { ChildNode, makePgn, Node, type PgnNodeData } from 'chessops/pgn';

import {
  addMove,
  createTree,
  getNode,
  moveLabel,
  promoteVariation,
  type MoveNode,
  type MoveTree,
  type NodeId,
} from './move-tree';
import { parseNagGlyph } from './nags';
import { fromFen, START_FEN, toFen } from './position';

/**
 * PGN in and out. Writing uses chessops. Reading has its own scanner because
 * chessops skips tokens it can't read, and we must show them instead, with
 * the line they're on. Legality is still chessops' call, through `addMove`.
 */

export type PgnProblem = {
  /** 1-based line in the pasted text. */
  line: number;
  message: string;
  /** That line as pasted. */
  text: string;
};

export type PgnGame = {
  headers: Record<string, string>;
  tree: MoveTree;
  problems: PgnProblem[];
};

const HEADER = /\[\s*([A-Za-z0-9_]+)\s+"((?:[^"\\\n]|\\.)*)"\s*\]/y;
const RESULT =
  /(?:1\s?[-–]\s?0|0\s?[-–]\s?1|1\/2\s?[-–]\s?1\/2|½\s?[-–]\s?½|\*)(?![^\s(){};[])/y;
const NAG = /\$(\d+)/y;
const CASTLE_ZEROS = /^0-0(-0)?/;
// "12.", "12...", "12…", a bare "12", or dots on their own.
const MOVE_NUMBER = /\d+\s*(?:\.+|…)|\d+(?=[\s(){};]|$)|\.+|…/y;
const WORD = /[^\s(){};[\]$]+/y;
const SAN_SHAPE =
  /^(?:[NBRQK]?[a-h]?[1-8]?x?[a-h][1-8](?:=?[NBRQ])?|O-O(?:-O)?)[+#]?$/;

type Frame = {
  /** Position the next move is played from. */
  at: NodeId;
  /** Parent of `at`, where a "(" goes back to. */
  before: NodeId;
  hasMove: boolean;
  /** Whether `at` was first written by this line, not shared with another. */
  owns: boolean;
  startingComment?: string;
  /** Set after a move we couldn't read: the rest of the line has no board. */
  broken: boolean;
  openedAt: number;
};

const join = (a: string | undefined, b: string) => (a ? `${a} ${b}` : b);

class GameBuilder {
  headers: Record<string, string> = {};
  tree: MoveTree = createTree();
  problems: PgnProblem[] = [];
  stack: Frame[] = [GameBuilder.frame(null, null, 0)];
  started = false;
  inMoves = false;
  line: number;

  private lines: string[];

  constructor(lines: string[], line: number) {
    this.lines = lines;
    this.line = line;
  }

  static frame(at: NodeId, before: NodeId, openedAt: number): Frame {
    return { at, before, hasMove: false, owns: false, broken: false, openedAt };
  }

  get top(): Frame {
    return this.stack[this.stack.length - 1];
  }

  problem(line: number, message: string) {
    this.problems.push({ line, message, text: this.lines[line - 1].trim() });
  }

  header(line: number, name: string, value: string) {
    this.headers[name] = value;
    if (name === 'FEN') {
      try {
        this.tree.startFen = toFen(fromFen(value));
      } catch {
        this.problem(line, "The FEN header isn't a legal position");
        this.top.broken = true;
      }
    }
    if (name === 'Variant' && !/^(standard|from position)$/i.test(value)) {
      this.problem(
        line,
        `${value} games aren't supported, only standard chess`,
      );
      this.top.broken = true;
    }
  }

  // The tree being built is ours alone, so nodes are edited in place.
  private edit(id: NodeId, change: (node: MoveNode) => void) {
    const node = getNode(this.tree, id);
    if (node) change(node);
  }

  comment(text: string) {
    const frame = this.top;
    if (frame.broken || !text) return;
    if (frame.hasMove) {
      this.edit(frame.at, (n) => (n.comment = join(n.comment, text)));
    } else if (this.stack.length === 1) {
      this.tree.comment = join(this.tree.comment, text);
    } else {
      frame.startingComment = join(frame.startingComment, text);
    }
  }

  nag(line: number, nag: number) {
    const frame = this.top;
    if (frame.broken) return;
    if (!frame.hasMove) {
      this.problem(line, 'This annotation has no move before it');
      return;
    }
    this.edit(frame.at, (n) => {
      if (!n.nags?.includes(nag)) n.nags = [...(n.nags ?? []), nag];
    });
  }

  move(line: number, san: string, raw: string) {
    const frame = this.top;
    if (frame.broken) return;
    const result = addMove(this.tree, frame.at, { san });
    if ('error' in result) {
      frame.broken = true;
      const last = getNode(this.tree, frame.at);
      const where = last ? `after ${moveLabel(last)}` : 'in this position';
      this.problem(
        line,
        SAN_SHAPE.test(san)
          ? `${raw} isn't a legal move ${where}`
          : `Can't read “${raw}” as a move`,
      );
      return;
    }
    // A variation that repeats the main move ("1.e4 (1.e4 c5) e5") has put its
    // continuation first; the line itself goes back in front.
    const leads = this.stack.length === 1 || (frame.hasMove && frame.owns);
    this.tree = leads
      ? promoteVariation(result.tree, result.nodeId)
      : result.tree;
    frame.owns = result.added;
    if (frame.startingComment) {
      const { startingComment } = frame;
      this.edit(result.nodeId, (n) => {
        n.startingComment = join(n.startingComment, startingComment);
      });
      frame.startingComment = undefined;
    }
    frame.before = frame.at;
    frame.at = result.nodeId;
    frame.hasMove = true;
  }

  open(line: number) {
    const frame = this.top;
    if (!frame.hasMove && !frame.broken) {
      this.problem(line, 'This variation has no move before it');
    }
    const next = GameBuilder.frame(frame.before, frame.before, line);
    next.broken = frame.broken || !frame.hasMove;
    this.stack.push(next);
  }

  close(line: number) {
    if (this.stack.length === 1) {
      this.problem(line, 'This “)” has no matching “(”');
      return;
    }
    this.stack.pop();
  }

  finish(result?: string): PgnGame {
    for (const frame of this.stack.slice(1)) {
      this.problem(frame.openedAt, 'This “(” is never closed');
    }
    if (this.tree.root.length === 0 && this.problems.length === 0) {
      this.problem(this.line, 'This game has no moves');
    }
    if (result && !this.headers.Result) this.headers.Result = result;
    this.problems.sort((a, b) => a.line - b.line);
    return {
      headers: this.headers,
      tree: this.tree,
      problems: this.problems,
    };
  }
}

function normaliseResult(text: string): string {
  return text.replace(/\s/g, '').replace('–', '-').replaceAll('½', '1/2');
}

/** Read every game in the text. Never throws; see each game's `problems`. */
export function parsePgn(input: string): PgnGame[] {
  const text = input.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const lines = text.split('\n');
  const games: PgnGame[] = [];

  let i = 0;
  let line = 1;
  let game = new GameBuilder(lines, 1);

  const match = (pattern: RegExp) => {
    pattern.lastIndex = i;
    return pattern.exec(text);
  };
  const begin = () => {
    if (!game.started) {
      game.started = true;
      game.line = line;
    }
  };
  const end = (result?: string) => {
    if (game.started) games.push(game.finish(result));
    game = new GameBuilder(lines, line);
  };
  /** Move past `length` characters, keeping the line count right. */
  const advance = (length: number) => {
    for (const stop = i + length; i < stop; i++) {
      if (text[i] === '\n') line++;
    }
  };
  const restOfLine = () => {
    const newline = text.indexOf('\n', i);
    return (newline === -1 ? text.length : newline) - i;
  };

  while (i < text.length) {
    const char = text[i];

    if (/\s/.test(char)) {
      advance(1);
      continue;
    }
    if (char === '%' && (i === 0 || text[i - 1] === '\n')) {
      advance(restOfLine());
      continue;
    }

    if (char === '[') {
      if (game.inMoves) end();
      begin();
      const header = match(HEADER);
      if (header) {
        game.header(line, header[1], header[2].replace(/\\(.)/g, '$1'));
        advance(header[0].length);
      } else {
        game.problem(line, "Can't read this header");
        advance(restOfLine());
      }
      continue;
    }

    begin();

    const result = match(RESULT);
    if (result) {
      advance(result[0].length);
      // Inside a variation a result is only an author's remark.
      if (game.stack.length === 1) end(normaliseResult(result[0]));
      continue;
    }

    game.inMoves = true;

    if (char === '{') {
      const close = text.indexOf('}', i);
      if (close === -1) {
        game.problem(line, 'This comment is never closed with “}”');
        advance(text.length - i);
      } else {
        game.comment(
          text
            .slice(i + 1, close)
            .replace(/\s+/g, ' ')
            .trim(),
        );
        advance(close - i + 1);
      }
      continue;
    }
    if (char === ';') {
      const length = restOfLine();
      game.comment(text.slice(i + 1, i + length).trim());
      advance(length);
      continue;
    }
    if (char === '(') {
      game.open(line);
      advance(1);
      continue;
    }
    if (char === ')') {
      game.close(line);
      advance(1);
      continue;
    }

    const nag = match(NAG);
    if (nag) {
      game.nag(line, Number(nag[1]));
      advance(nag[0].length);
      continue;
    }

    const number = match(MOVE_NUMBER);
    if (number) {
      advance(number[0].length);
      continue;
    }

    const word = match(WORD)?.[0] ?? char;
    const glyph = parseNagGlyph(word);
    if (glyph !== undefined) {
      game.nag(line, glyph);
    } else if (!/^e\.?p\.?$/.test(word)) {
      const [, move, suffix] = /^(.*?)([!?□±∓⩲⩱∞]*)$/s.exec(word)!;
      const san = move.replace(CASTLE_ZEROS, (_, long) =>
        long ? 'O-O-O' : 'O-O',
      );
      game.move(line, san, move || word);
      if (suffix) {
        const suffixNag = parseNagGlyph(suffix);
        if (suffixNag !== undefined) game.nag(line, suffixNag);
        else if (!game.top.broken) {
          game.problem(line, `Can't read the annotation “${suffix}”`);
        }
      }
    }
    advance(word.length);
  }
  end();
  return games;
}

function toPgnNodes(nodes: MoveNode[], target: Node<PgnNodeData>) {
  const stack = [{ nodes, target }];
  while (stack.length) {
    const { nodes, target } = stack.pop()!;
    for (const node of nodes) {
      const child = new ChildNode<PgnNodeData>({
        san: node.san,
        nags: node.nags,
        comments: node.comment ? [node.comment] : undefined,
        startingComments: node.startingComment
          ? [node.startingComment]
          : undefined,
      });
      target.children.push(child);
      stack.push({ nodes: node.children, target: child });
    }
  }
}

export function toPgn(
  tree: MoveTree,
  headers: Record<string, string> = {},
): string {
  const all = new Map(Object.entries(headers));
  if (tree.startFen !== START_FEN) {
    all.set('SetUp', '1');
    all.set('FEN', tree.startFen);
  }
  const moves = new Node<PgnNodeData>();
  toPgnNodes(tree.root, moves);
  return makePgn({
    headers: all,
    comments: tree.comment ? [tree.comment] : undefined,
    moves,
  });
}

/** Comment text for display: drops commands such as [%clk 0:03:00]. */
export function commentText(comment: string): string {
  return comment
    .replace(/\[%[^\]]*\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}
