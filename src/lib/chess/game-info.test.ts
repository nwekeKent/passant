import { parsePgn } from '@/lib/chess/pgn';

import { gameMeta, gameTitle, lichessUrl, moveCount } from './game-info';

it('names a game from whatever headers it has', () => {
  expect(gameTitle({ White: 'Anderssen', Black: 'Kieseritzky' })).toBe(
    'Anderssen – Kieseritzky',
  );
  expect(gameTitle({ White: '?', Black: '?', Event: 'Club night' })).toBe(
    'Club night',
  );
  expect(gameTitle({})).toBe('Pasted game');
});

it('lists only known details', () => {
  expect(
    gameMeta({
      White: 'A',
      Event: 'London',
      Date: '1851.06.??',
      Result: '1/2-1/2',
    }),
  ).toBe('London · 1851-06 · ½–½');
  expect(gameMeta({ Date: '????.??.??', Result: '*' })).toBe('');
});

it('counts moves and links to Lichess', () => {
  const [{ tree }] = parsePgn('1. e4 e5 2. Nf3');
  expect(moveCount(tree)).toBe('2 moves');
  expect(lichessUrl({ source: 'pgn', sourceId: 'x' }, tree, 3)).toBe(
    'https://lichess.org/analysis/pgn/e4_e5_Nf3#3',
  );
  expect(lichessUrl({ source: 'lichess', sourceId: 'abcd1234' }, tree, 3)).toBe(
    'https://lichess.org/abcd1234#3',
  );
});
