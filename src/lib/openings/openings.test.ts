import { readFileSync } from 'node:fs';

import { lineSteps } from '@/lib/db/lines';

import {
  familiesOf,
  formatMoves,
  hasMoveFor,
  loadGuides,
  parseGuideMoves,
  readRows,
  searchLines,
  shareComments,
  slugOf,
} from './catalog';

const named = readRows(
  JSON.parse(readFileSync('public/opening-lines.json', 'utf8')),
);
const families = familiesOf(named);

it('reads moves and what is said about them', () => {
  expect(parseGuideMoves('e4 {Takes space, e.g. d5.} c5 Nf3 {Good.}')).toEqual({
    moves: ['e4', 'c5', 'Nf3'],
    comments: { 0: 'Takes space, e.g. d5.', 2: 'Good.' },
  });
});

it('shares comments on moves that lines have in common', () => {
  const [, second] = shareComments([
    { name: 'a', ...parseGuideMoves('e4 {First.} e5 {Same.} Nf3 {Only a.}') },
    { name: 'b', ...parseGuideMoves('e4 {Own.} e5 Nc3') },
  ]);
  expect(second.comments).toEqual({ 0: 'Own.', 1: 'Same.' });
});

describe('the guides', async () => {
  const guides = await loadGuides();

  it('has twelve, each with its own address', () => {
    expect(new Set(guides.map((g) => g.id)).size).toBe(12);
    for (const { id, families: names } of guides) {
      for (const name of names) {
        expect(families.map((f) => f.name)).toContain(name);
      }
      // A family with this address would be out of reach.
      const clash = families.find((f) => f.id === id);
      if (clash) expect(names).toContain(clash.name);
    }
  });

  it.each(guides.flatMap((g) => g.lines.map((l) => [l.name, g, l] as const)))(
    '%s: every move is legal, and written as it is played',
    (_name, guide, line) => {
      const steps = lineSteps({ side: guide.side, moves: line.moves });
      expect(steps.map((s) => s.san)).toEqual(line.moves);
      expect(line.moves.length).toBeGreaterThanOrEqual(9);
      expect(line.moves.length).toBeLessThanOrEqual(22);
      // Nothing left over from a brace that wasn't closed.
      expect(Object.values(line.comments!).join('')).not.toMatch(/[{}]/);
    },
  );
});

describe('the named lines', () => {
  it('are all legal', () => {
    for (const { moves } of named) lineSteps({ side: 'white', moves });
    expect(named.length).toBeGreaterThan(3000);
  });

  it('come in families, each with its own address', () => {
    expect(new Set(families.map((f) => f.id)).size).toBe(families.length);
    expect(slugOf("King's Indian Defense")).toBe('kings-indian-defense');
    expect(slugOf('Grünfeld Defense')).toBe('grunfeld-defense');
  });

  it('are found by any words of their name, accents aside', () => {
    const found = searchLines(named, 'grunfeld exch');
    expect(found.length).toBeGreaterThan(0);
    expect(found.every((l) => l.name.includes('Exchange'))).toBe(true);
    expect(searchLines(named, 'xyzzy')).toEqual([]);
    expect(searchLines(named, ' ')).toBe(named);
  });
});

it('knows whether a side has a move in a line', () => {
  const line = { name: '', moves: ['e4'] };
  expect(hasMoveFor('white', line)).toBe(true);
  expect(hasMoveFor('black', line)).toBe(false);
});

it('writes moves with their numbers', () => {
  expect(formatMoves(['e4', 'e5', 'Nf3'])).toBe('1.e4 e5 2.Nf3');
});
