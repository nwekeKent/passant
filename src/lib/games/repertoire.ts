import type { Side } from '@/lib/chess/position';
import type { Game, Speed } from '@/lib/db/types';

/** Results from one player's side. Unfinished games count in `games` only. */
export type Score = { games: number; won: number; drawn: number; lost: number };

export type MoveScore = Score & { san: string };

export type ReachedGame = {
  id: number;
  /** Where the position comes up, for opening the game there. */
  ply: number;
  headers: Record<string, string>;
  speed?: Speed;
};

export type PositionReport = Score & {
  /** What was played here, most often first. */
  moves: MoveScore[];
  /** The most recent games that got here. */
  recent: ReachedGame[];
};

/** What's needed of a game. The PGN isn't, and takes the most memory. */
export type RepertoireGame = Pick<
  Game,
  'id' | 'positionKeys' | 'headers' | 'playedAt' | 'speed'
> & { moves: string[] };

export type ReportFilter = { speed?: Speed; since?: number };

const RECENT = 8;

const emptyScore = (): Score => ({ games: 0, won: 0, drawn: 0, lost: 0 });

function count(score: Score, result: string | undefined, side: Side) {
  score.games++;
  if (result === '1/2-1/2') score.drawn++;
  else if (result === '1-0' || result === '0-1') {
    const won = (result === '1-0') === (side === 'white');
    score[won ? 'won' : 'lost']++;
  }
}

/**
 * What happened in a player's games from one position, whichever way they got
 * to it. `games` are all theirs with `side`. A game that repeats the position
 * counts once, with the move played the first time.
 */
export function reportPosition(
  games: RepertoireGame[],
  side: Side,
  key: string,
  { speed, since }: ReportFilter = {},
): PositionReport {
  const total = emptyScore();
  const moves = new Map<string, MoveScore>();
  const reached: { game: RepertoireGame; ply: number }[] = [];
  for (const game of games) {
    if (speed && game.speed !== speed) continue;
    if (since !== undefined && (game.playedAt ?? 0) < since) continue;
    const ply = game.positionKeys.indexOf(key);
    if (ply === -1) continue;
    reached.push({ game, ply });
    const { Result } = game.headers;
    count(total, Result, side);
    const san = game.moves[ply];
    // The game ended here.
    if (!san) continue;
    const move = moves.get(san) ?? { san, ...emptyScore() };
    moves.set(san, move);
    count(move, Result, side);
  }
  return {
    ...total,
    moves: [...moves.values()].sort(
      (a, b) => b.games - a.games || a.san.localeCompare(b.san),
    ),
    recent: reached
      .sort((a, b) => (b.game.playedAt ?? 0) - (a.game.playedAt ?? 0))
      .slice(0, RECENT)
      .map(({ game, ply }) => ({
        id: game.id,
        ply,
        headers: game.headers,
        speed: game.speed,
      })),
  };
}
