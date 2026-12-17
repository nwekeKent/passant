import { mainLine } from '@/lib/chess/move-tree';
import { parsePgn } from '@/lib/chess/pgn';
import { mainLineKeys } from '@/lib/db/games';
import { playerId, SPEEDS } from '@/lib/db/players';
import type { Game, New, Speed } from '@/lib/db/types';
import { reviewFromLichess, type LichessAnalysis } from '@/lib/review/lichess';

export type Skipped = {
  /** Chess960 and the like, which the board can't show. */
  variants: number;
  /** Ended before a move was played. */
  empty: number;
  unreadable: number;
};

export type ReadGames = {
  games: New<Game>[];
  skipped: Skipped;
  /** When each was played, the skipped ones included. */
  times: number[];
  /** Names as their owners write them, by `Player.id`. */
  names: Record<string, string>;
};

type LichessGame = LichessAnalysis & {
  id: string;
  variant: string;
  speed: string;
  createdAt: number;
  players: Record<'white' | 'black', { user?: { name: string } }>;
  moves?: string;
  pgn: string;
};

function parseLine(line: string): LichessGame | undefined {
  try {
    const game = JSON.parse(line) as Partial<LichessGame>;
    return typeof game.id === 'string' && typeof game.createdAt === 'number'
      ? (game as LichessGame)
      : undefined;
  } catch {
    return undefined;
  }
}

function speedOf(speed: string): Speed | undefined {
  if (speed === 'ultraBullet') return 'bullet';
  return SPEEDS.find((known) => known === speed);
}

/**
 * Lichess's games as records to save. Every move is checked; a game with one
 * that isn't legal is counted and left out, never saved in part.
 */
export function readLichessGames(lines: string[]): ReadGames {
  const read: ReadGames = {
    games: [],
    skipped: { variants: 0, empty: 0, unreadable: 0 },
    times: [],
    names: {},
  };
  for (const line of lines) {
    const game = parseLine(line);
    if (!game) {
      read.skipped.unreadable++;
      continue;
    }
    read.times.push(game.createdAt);
    const players = [game.players?.white, game.players?.black].flatMap(
      (player) => {
        if (!player?.user) return [];
        const id = playerId(player.user.name);
        read.names[id] = player.user.name;
        return id;
      },
    );
    if (game.variant !== 'standard' && game.variant !== 'fromPosition') {
      read.skipped.variants++;
      continue;
    }
    if (!game.moves) {
      read.skipped.empty++;
      continue;
    }
    const parsed = parsePgn(game.pgn ?? '');
    if (parsed.length !== 1 || parsed[0].problems.length > 0) {
      read.skipped.unreadable++;
      continue;
    }
    const [{ headers, tree }] = parsed;
    const review = reviewFromLichess(
      [tree.startFen, ...mainLine(tree).map((node) => node.fenAfter)],
      game,
    );
    read.games.push({
      source: 'lichess',
      sourceId: game.id,
      pgn: game.pgn.trim(),
      headers,
      playedAt: game.createdAt,
      players,
      speed: speedOf(game.speed),
      moves: mainLine(tree)
        .map((node) => node.san)
        .join(' '),
      positionKeys: mainLineKeys(tree),
      ...(review && { review }),
    });
  }
  return read;
}
