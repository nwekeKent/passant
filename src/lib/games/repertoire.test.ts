import 'fake-indexeddb/auto';

import { addMove, createTree, mainLine } from '@/lib/chess/move-tree';
import { positionKey } from '@/lib/chess/position-key';
import { START_FEN } from '@/lib/chess/position';
import { saveImported } from '@/lib/db/players';
import { PassantDB } from '@/lib/db/schema';

import { lichessLine } from './fixtures';
import { createRepertoire } from './load-repertoire';
import { readLichessGames } from './read';

function keyAfter(moves: string) {
  let tree = createTree();
  for (const san of moves.split(' ').filter(Boolean)) {
    const added = addMove(tree, mainLine(tree).at(-1)?.id ?? null, { san });
    if ('error' in added) throw new Error(added.error);
    tree = added.tree;
  }
  return positionKey(mainLine(tree).at(-1)?.fenAfter ?? START_FEN);
}

type Line = Parameters<typeof lichessLine>[0];
let n = 0;
async function setUp(lines: Omit<Line, 'id'>[]) {
  const db = new PassantDB(`repertoire-test-${n++}`);
  const save = (more: Omit<Line, 'id'>[], from = 0) =>
    saveImported(
      readLichessGames(
        more.map((line, i) => lichessLine({ id: `g${from + i}`, ...line })),
      ).games,
      { id: 'lichess:rival', name: 'Rival', isMe: false, speeds: ['blitz'] },
      db,
    );
  await save(lines);
  const report = createRepertoire(db);
  const ask = (
    moves: string,
    more: Partial<Parameters<typeof report>[0]> = {},
  ) =>
    report({
      players: ['lichess:rival'],
      side: 'black',
      key: keyAfter(moves),
      ...more,
    });
  return { ask, save };
}

describe('reportPosition', () => {
  it("counts moves and results from the player's side", async () => {
    const { ask } = await setUp([
      { at: 1, moves: 'e4 c5 Nf3', result: '1-0' },
      { at: 2, moves: 'e4 c5 Nc3', result: '0-1' },
      { at: 3, moves: 'e4 e5', result: '1/2-1/2' },
      // Rival has White here, so it says nothing about their Black games.
      { at: 4, moves: 'e4 e6', white: 'Rival', black: 'Kent' },
    ]);
    const after = await ask('e4');
    expect(after).toMatchObject({ games: 3, won: 1, drawn: 1, lost: 1 });
    expect(after.moves).toEqual([
      { san: 'c5', games: 2, won: 1, drawn: 0, lost: 1 },
      { san: 'e5', games: 1, won: 0, drawn: 1, lost: 0 },
    ]);
    const white = await ask('e4', { side: 'white' });
    expect(white.moves).toEqual([
      { san: 'e6', games: 1, won: 1, drawn: 0, lost: 0 },
    ]);
  });

  it('puts different move orders together', async () => {
    const { ask } = await setUp([
      { at: 1, moves: 'd4 d5 c4 e6' },
      { at: 2, moves: 'c4 e6 d4 d5 Nc3' },
    ]);
    const report = await ask('d4 d5 c4 e6');
    expect(report.games).toBe(2);
    expect(report.moves.map((move) => move.san)).toEqual(['Nc3']);
    expect(report.recent.map(({ ply }) => ply)).toEqual([4, 4]);
  });

  it('counts a repeated position once, with the first move', async () => {
    const { ask } = await setUp([{ at: 1, moves: 'Nf3 Nf6 Ng1 Ng8 e4 e5' }]);
    expect((await ask('')).moves).toMatchObject([{ san: 'Nf3', games: 1 }]);
    expect((await ask('e4')).moves).toMatchObject([{ san: 'e5', games: 1 }]);
  });

  it('keeps to a speed and a period', async () => {
    const { ask } = await setUp([
      { at: 1000, moves: 'e4 c5', speed: 'rapid' },
      { at: 2000, moves: 'e4 e5', speed: 'blitz' },
    ]);
    expect((await ask('e4', { speed: 'rapid' })).moves[0].san).toBe('c5');
    expect((await ask('e4', { since: 1500 })).moves[0].san).toBe('e5');
  });

  it('notices newly imported games', async () => {
    const { ask, save } = await setUp([{ at: 1 }]);
    expect((await ask('')).games).toBe(1);
    await save([{ at: 2 }], 1);
    const { games, recent } = await ask('');
    expect(games).toBe(2);
    expect(recent[0].headers.Date).toBe('1970.01.01');
  });

  it('puts the games of several accounts together', async () => {
    const { ask } = await setUp([
      { at: 1, moves: 'e4 c5' },
      { at: 2, moves: 'e4 e5', black: 'Second' },
      // Between the two: it counts once for each side.
      { at: 3, moves: 'e4 e6', white: 'Second' },
    ]);
    const players = ['lichess:rival', 'lichess:second'];
    const black = await ask('e4', { players });
    expect(black.moves.map(({ san }) => san)).toEqual(['c5', 'e5', 'e6']);
    const white = await ask('e4', { players, side: 'white' });
    expect(white.moves).toMatchObject([{ san: 'e6', games: 1 }]);
  });

  it('has nothing for a position that never came up', async () => {
    const { ask } = await setUp([{ at: 1 }]);
    expect(await ask('a3')).toMatchObject({ games: 0, moves: [], recent: [] });
  });
});
