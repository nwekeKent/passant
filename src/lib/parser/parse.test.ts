import { mainLine, type MoveNode, type MoveTree } from '@/lib/chess/move-tree';
import { parsePgn, toPgn } from '@/lib/chess/pgn';
import { play, fromFen } from '@/lib/chess/position';

import { parseText } from './parse';
import type { ParseOptions } from './types';

type Expected = {
  pgn: string;
  start?: { fen: string; source: ParseOptions['source'] };
  /** Every hint, skipped, unreadable and waiting token, in order. */
  other?: [text: string, status: string][];
  /** Notes that must appear somewhere. */
  notes?: string[];
  pages?: number[];
  /** Offered for the first problem, in any order. */
  suggests?: string[];
};

const texts = import.meta.glob<string>('./fixtures/*.txt', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const expectations = import.meta.glob<Expected>('./fixtures/*.expected.json', {
  import: 'default',
  eager: true,
});

const ORDINARY = ['move', 'number', 'nag', 'prose'];

function strip(tree: MoveTree) {
  const clean = ({ id: _id, children, ...rest }: MoveNode): object => ({
    ...rest,
    children: children.map(clean),
  });
  return { comment: tree.comment, root: tree.root.map(clean) };
}

function everyMoveIsLegal(tree: MoveTree) {
  const check = (fen: string, nodes: MoveNode[]) => {
    for (const node of nodes) {
      expect(play(fromFen(fen), node.san)).not.toHaveProperty('error');
      check(node.fenAfter, node.children);
    }
  };
  check(tree.startFen, tree.root);
}

describe('fixtures', () => {
  it('has at least 25', () => {
    expect(Object.keys(texts).length).toBeGreaterThanOrEqual(25);
  });

  it.each(Object.entries(texts))('%s', (path, text) => {
    const expected = expectations[path.replace('.txt', '.expected.json')];
    const result = parseText(text, {
      startFen: expected.start?.fen,
      source: expected.start?.source,
    });
    const other = result.tokens
      .filter((t) => !ORDINARY.includes(t.status))
      .map((t) => [t.text, t.status]);
    expect(other).toEqual(expected.other ?? []);

    const header = `[FEN "${result.tree.startFen}"]\n\n`;
    const [game] = expected.pgn ? parsePgn(header + expected.pgn) : [];
    if (game) {
      expect(game.problems).toEqual([]);
      expect(toPgn(result.tree)).toBe(toPgn(game.tree));
      expect(strip(result.tree)).toEqual(strip(game.tree));
    } else {
      expect(result.tree.root).toEqual([]);
    }

    const notes = result.tokens.flatMap((t) => t.note?.split(', ') ?? []);
    const whole = result.tokens.flatMap((t) => t.note ?? []);
    for (const note of expected.notes ?? []) {
      expect([...notes, ...whole]).toContain(note);
    }
    expect(result.pages).toEqual(expected.pages ?? []);
    if (expected.suggests) {
      const problem = result.tokens[result.firstProblem!];
      expect(problem.suggestions).toEqual(
        expect.arrayContaining(expected.suggests),
      );
    }
    everyMoveIsLegal(result.tree);
  });

  it.each(Object.entries(texts))('%s: no text is dropped', (_, text) => {
    const { tokens } = parseText(text);
    let at = 0;
    for (const token of tokens) {
      expect(text.slice(at, token.start)).toMatch(/^[\s­-]*$/);
      expect(token.text).toBe(text.slice(token.start, token.end));
      at = token.end;
    }
    expect(text.slice(at).trim()).toBe('');
  });
});

describe('fixes', () => {
  const text = '1.e4 e5 2.Nf3 Nc6 3.Bb6 a6 4.Ba4';
  const at = text.indexOf('Bb6');
  const sans = (fixes: ParseOptions['fixes'], source = text) =>
    mainLine(parseText(source, { fixes }).tree).map((n) => n.san);

  it('a typed move frees everything after it', () => {
    const result = parseText(text, { fixes: { [at]: 'Bb5' } });
    expect(result.firstProblem).toBeUndefined();
    expect(mainLine(result.tree)).toHaveLength(7);
  });

  it('an illegal fix stays a problem', () => {
    const result = parseText(text, { fixes: { [at]: 'Bb7' } });
    expect(result.tokens[result.firstProblem!].note).toContain('Bb7');
    expect(mainLine(result.tree)).toHaveLength(4);
  });

  it('several moves can fill a gap', () => {
    const gap = '1.e4 e5 2.Nf3 Nc6\n5.d3 d6 6.c3';
    expect(
      sans({ [gap.indexOf('d3')]: '3.Bc4 Bc5 4.O-O Nf6 5.d3' }, gap),
    ).toEqual('e4 e5 Nf3 Nc6 Bc4 Bc5 O-O Nf6 d3 d6 c3'.split(' '));
  });

  it('a missing move makes the replies to it side lines', () => {
    const overview = texts['./fixtures/opening-overview.txt'];
    const result = parseText(overview, {
      fixes: { [overview.indexOf('g5')]: 'Nf3' },
    });
    expect(result.firstProblem).toBeUndefined();
    const line = mainLine(result.tree);
    expect(line.map((n) => n.san)).toEqual([
      'e4',
      'e5',
      'f4',
      'exf4',
      'Nf3',
      'g5',
    ]);
    expect(line[4].children.map((n) => n.san)).toEqual([
      'g5',
      'd6',
      'Ne7',
      'd5',
    ]);
    expect(line[3].children.map((n) => n.san)).toEqual(['Nf3', 'Bc4']);
  });

  it('moves before the first one can be typed in', () => {
    expect(sans({ 2: '1 e4 e5' }, '2 f4 exf4')).toEqual([
      'e4',
      'e5',
      'f4',
      'exf4',
    ]);
  });

  it('a token can be set aside as not a move', () => {
    const noisy = '1.e4 e5 B12 2.Nf3 Nc6';
    expect(sans(undefined, noisy)).toEqual(['e4', 'e5']);
    expect(sans({ [noisy.indexOf('B12')]: null }, noisy)).toEqual([
      'e4',
      'e5',
      'Nf3',
      'Nc6',
    ]);
  });
});

it('reads a 2,000-move text in under a second', () => {
  const round = ['Nf3 Nf6', 'Ng1 Ng8'];
  const text = Array.from(
    { length: 1000 },
    (_, i) => `${i + 1}.${round[i % 2]}`,
  ).join(' ');
  const start = performance.now();
  const { tree, firstProblem } = parseText(text);
  expect(performance.now() - start).toBeLessThan(1000);
  expect(firstProblem).toBeUndefined();
  expect(mainLine(tree)).toHaveLength(2000);
});

it('survives random damage: no crash, no lost text, nothing illegal', () => {
  let seed = 7;
  const random = (n: number) => {
    seed = (seed * 48271) % 2147483647;
    return seed % n;
  };
  const noise = '()[]{}.…-–0O1lI8Nxf3+!?=$§ \n­é♘';
  for (const text of Object.values(texts)) {
    for (let round = 0; round < 12; round++) {
      const chars = [...text];
      for (let n = 0; n < 4; n++) {
        chars.splice(
          random(chars.length + 1),
          random(3),
          noise[random(noise.length)],
        );
      }
      const damaged = chars.join('');
      const result = parseText(damaged);
      const shown = result.tokens.map((t) => t.text).join('');
      const squeeze = (s: string) => s.replace(/[\s­-]/g, '');
      expect(squeeze(shown)).toBe(squeeze(damaged));
      everyMoveIsLegal(result.tree);
    }
  }
});
