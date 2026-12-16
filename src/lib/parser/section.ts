import {
  countMoves,
  type MoveNode,
  type MoveTree,
} from '@/lib/chess/move-tree';

import { clean } from './clean';
import type { Fixes } from './fixes';
import { looksLikeMove } from './normalise';
import { ANOTHER_GAME, parseText } from './parse';
import { tokenize } from './tokenize';
import type { ParseResult, StartSource } from './types';

/** What the reader has said about an example: its start, and its fixes. */
export type SavedReading = {
  startFen?: string;
  source?: StartSource;
  /** By offset from the start of the example's text. */
  fixes?: Fixes;
};

/** A game or line found in a section of a book. */
export type ReadExample = {
  /** Offsets in the section's text, for the tokens too. */
  start: number;
  end: number;
  title?: string;
  tokens: ParseResult['tokens'];
  /** The words between moves stay in the book, so it has no comments. */
  tree: MoveTree;
};

const LABEL =
  /^(?:illustrative |model |example )?(?:game|example|exercise|position|problem|diagram)\s+\d+/i;
const MAX_TITLE = 120;
/** A move or two in passing isn't an example. */
const MIN_MOVES = 2;

type Part = { start: number; title?: string; labelled: boolean };

/** The first numbered move on a line, outside brackets. */
function firstMove(
  line: string,
): { ply: number; atStart: boolean } | undefined {
  let depth = 0;
  const lexemes = tokenize(clean(line).text);
  for (let i = 0; i < lexemes.length; i++) {
    const { kind, value, black } = lexemes[i];
    if (kind === 'open') depth++;
    if (kind === 'close') depth--;
    const next = lexemes[i + 1];
    if (
      depth <= 0 &&
      kind === 'number' &&
      value &&
      next?.kind === 'word' &&
      looksLikeMove(next.text)
    ) {
      return { ply: value * 2 - (black ? 0 : 1), atStart: i === 0 };
    }
  }
  return undefined;
}

/**
 * Where a section's games and lines begin: at a label such as "Game 12", and
 * wherever the moves go back to move 1 at a heading or a new paragraph.
 */
function divide(text: string, headings: number[]): Part[] {
  const isHeading = new Set(headings);
  let offset = 0;
  const lines = text.split('\n').map((line) => {
    const start = offset;
    offset += line.length + 1;
    const words = line.trim();
    return {
      start,
      words,
      move: firstMove(line),
      labelled: words.length <= MAX_TITLE && LABEL.test(words),
      heading: isHeading.has(start) && words !== '',
    };
  });

  const parts: Part[] = [{ start: 0, labelled: false }];
  let hasMoves = false;
  const open = (start: number, title?: string, labelled = false) => {
    parts.push({ start, title, labelled });
    hasMoves = false;
  };

  lines.forEach((line, i) => {
    const part = parts[parts.length - 1];
    if (line.labelled || line.heading) {
      const ahead = lines.slice(i).find((l) => l.move)?.move;
      const title = line.words.slice(0, MAX_TITLE);
      if (hasMoves) {
        if (ahead && (line.labelled || ahead.ply === 1)) {
          open(line.start, title, line.labelled);
        }
      } else if (!part.labelled) {
        Object.assign(part, { start: line.start, title });
        part.labelled = line.labelled;
      }
    } else if (line.move?.atStart && line.move.ply === 1 && hasMoves) {
      // "Morphy – Duke Karl, Paris 1858" above the moves names them.
      const above = lines.slice(0, i).findLast((l) => l.words);
      const caption =
        above &&
        above.start > part.start &&
        !above.move &&
        above.words.length <= 80 &&
        !/[.:;,?!]$/.test(above.words);
      open(
        caption ? above.start : line.start,
        caption ? above.words : undefined,
      );
    }
    if (line.move) hasMoves = true;
  });
  return parts;
}

function withoutComments(tree: MoveTree): MoveTree {
  const strip = (nodes: MoveNode[]): MoveNode[] =>
    nodes.map(
      ({
        comment: _c,
        startingComment: _s,
        source: _o,
        children,
        ...node
      }) => ({
        ...node,
        source: 'book',
        children: strip(children),
      }),
    );
  return { startFen: tree.startFen, root: strip(tree.root) };
}

/**
 * Read every game and line in a section of a book. Like pasted text, each
 * move is checked against its position, and problems are kept as tokens.
 */
export function readSection(
  text: string,
  headings: number[] = [],
  saved: Record<number, SavedReading> = {},
): ReadExample[] {
  const parts = divide(text, headings);
  const examples: ReadExample[] = [];
  let passedOn: string | undefined;

  const read = (start: number, end: number, title?: string) => {
    const { tokens, tree } = parseText(text.slice(start, end), saved[start]);
    // The game ended and another follows in the same paragraph.
    const next = tokens.findIndex((t) => t.note === ANOTHER_GAME);
    const kept = next === -1 ? tokens : tokens.slice(0, next);
    const stop = next === -1 ? end : start + tokens[next].start;
    const waiting = kept.filter(
      ({ status }) => status === 'unreadable' || status === 'waiting',
    ).length;
    // One the reader has worked on stays, whatever is left of it.
    if (saved[start] || countMoves(tree) + waiting >= MIN_MOVES) {
      examples.push({
        start,
        end: stop,
        title: title ?? passedOn,
        tokens: kept.map((token) => ({
          ...token,
          start: token.start + start,
          end: token.end + start,
        })),
        tree: withoutComments(tree),
      });
      passedOn = undefined;
    } else passedOn = title ?? passedOn;
    if (next > 0) read(stop, end);
  };

  parts.forEach(({ start, title }, i) =>
    read(start, parts[i + 1]?.start ?? text.length, title),
  );
  return examples;
}
