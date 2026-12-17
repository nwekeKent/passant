import { playerSide, yourSide } from './player-side';

const game = {
  source: 'lichess' as const,
  headers: { White: 'Rival', Black: 'Kent' },
};
const me = { id: 'lichess:kent', isMe: true };
const rival = { id: 'lichess:rival', isMe: false };

it('shows your side first, then the side of whoever was imported', () => {
  expect(playerSide(game, [me, rival])).toBe('black');
  expect(playerSide(game, [me])).toBe('black');
  expect(playerSide(game, [rival])).toBe('white');
  expect(playerSide(game, [])).toBe('white');
});

it('leaves pasted games alone', () => {
  expect(playerSide({ ...game, source: 'pgn' }, [me])).toBe('white');
});

it('knows which side was you, and when neither was', () => {
  expect(yourSide(game, [me, rival])).toBe('black');
  const other = { id: 'lichess:other', isMe: true };
  expect(yourSide(game, [other, me])).toBe('black');
  expect(yourSide(game, [rival])).toBeUndefined();
  expect(yourSide({ ...game, source: 'pgn' }, [me])).toBeUndefined();
});
