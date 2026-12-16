import { describeDue } from './describe-due';

it('says what is due and how long it takes', () => {
  const position = { kind: 'find-move' } as const;
  const puzzle = { kind: 'puzzle' } as const;
  expect(describeDue([puzzle])).toBe('1 puzzle, about 1 minute');
  expect(describeDue([position, position, position, puzzle])).toBe(
    '3 positions and 1 puzzle, about 3 minutes',
  );
});
