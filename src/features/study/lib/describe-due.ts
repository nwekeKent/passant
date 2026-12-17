import type { Card } from '@/lib/db';

const SECONDS_PER_CARD = 45;

const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/** "3 positions and 1 puzzle, about 3 minutes" */
export function describeDue(cards: Pick<Card, 'kind'>[]): string {
  const puzzles = cards.filter((c) => c.kind === 'puzzle').length;
  const openings = cards.filter((c) => c.kind === 'opening').length;
  const positions = cards.length - puzzles - openings;
  const parts = [
    positions > 0 && count(positions, 'position'),
    openings > 0 && count(openings, 'opening move'),
    puzzles > 0 && count(puzzles, 'puzzle'),
  ].filter(Boolean);
  const what = [parts.slice(0, -1).join(', '), parts.at(-1)]
    .filter(Boolean)
    .join(' and ');
  const minutes = Math.max(
    1,
    Math.round((cards.length * SECONDS_PER_CARD) / 60),
  );
  return `${what}, about ${count(minutes, 'minute')}`;
}
