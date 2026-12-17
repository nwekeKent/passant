import type { Guide } from '@/lib/openings/catalog';

import { commentsFor } from './line-comments';

const guides = [
  {
    id: 'scotch',
    name: 'Scotch Game',
    lines: [
      { name: 'Main', moves: ['e4', 'e5', 'Nf3'], comments: { 2: 'Attacks.' } },
    ],
  },
] as unknown as Guide[];

it("finds what the line's guide says about its moves", () => {
  const line = { guide: 'scotch', moves: ['e4', 'e5', 'Nf3'] };
  expect(commentsFor(line, guides)).toEqual({ 2: 'Attacks.' });
});

it('has nothing for other moves, no guide, or guides still loading', () => {
  const moves = ['e4', 'e5', 'Nf3'];
  expect(
    commentsFor({ guide: 'scotch', moves: ['e4', 'e5'] }, guides),
  ).toBeUndefined();
  expect(commentsFor({ moves }, guides)).toBeUndefined();
  expect(commentsFor({ guide: 'scotch', moves }, undefined)).toBeUndefined();
});
