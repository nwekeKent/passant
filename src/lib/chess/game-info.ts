import type { MoveTree } from '@/lib/chess/move-tree';
import { mainLine } from '@/lib/chess/move-tree';
import { START_FEN } from '@/lib/chess/position';

type Headers = Record<string, string>;

/** A header's value, unless it's one of PGN's ways to say "unknown". */
function known(value: string | undefined): string | undefined {
  return value && !/^[?.\-\s]*$/.test(value) ? value : undefined;
}

export function gameTitle(headers: Headers): string {
  const white = known(headers.White);
  const black = known(headers.Black);
  if (white || black) return `${white ?? 'White'} – ${black ?? 'Black'}`;
  return known(headers.Event) ?? 'Pasted game';
}

const RESULTS: Record<string, string> = {
  '1-0': '1–0',
  '0-1': '0–1',
  '1/2-1/2': '½–½',
};

/** "Event · 2024 · 1–0", with whatever is known. */
export function gameMeta(headers: Headers): string {
  const titled = known(headers.White) || known(headers.Black);
  const date = known(headers.UTCDate ?? headers.Date);
  return [
    titled && known(headers.Event),
    date?.replace(/(\.\?\?)+$/, '').replaceAll('.', '-'),
    RESULTS[headers.Result],
  ]
    .filter(Boolean)
    .join(' · ');
}

const SPEED_LABELS: Record<string, string> = {
  bullet: 'Bullet',
  blitz: 'Blitz',
  rapid: 'Rapid',
  classical: 'Classical',
  correspondence: 'Correspondence',
};
export const speedLabel = (speed: string) => SPEED_LABELS[speed] ?? speed;

/** As `gameMeta`, with the speed instead of the event for imported games. */
export function gameListMeta(game: {
  headers: Headers;
  speed?: string;
}): string {
  const { Opening, ECO } = game.headers;
  const meta = game.speed
    ? [speedLabel(game.speed), gameMeta({ ...game.headers, Event: '?' })].join(
        ' · ',
      )
    : gameMeta(game.headers);
  return [meta, known(Opening) ?? known(ECO)].filter(Boolean).join(' · ');
}

/** "23 moves" */
export function moveCount(tree: MoveTree): string {
  return countLabel(mainLine(tree).length);
}

/** "23 moves", from the number of half-moves. */
export function countLabel(plies: number): string {
  const moves = Math.ceil(plies / 2);
  return `${moves} ${moves === 1 ? 'move' : 'moves'}`;
}

/**
 * Lichess's analysis board for this game. The moves are part of the link, so
 * nothing is sent until it's opened.
 */
export function lichessUrl(
  game: { source: string; sourceId: string },
  tree: MoveTree,
  ply: number,
): string {
  if (game.source === 'lichess') {
    return `https://lichess.org/${game.sourceId}#${ply}`;
  }
  const moves = mainLine(tree).filter((n) => n.source !== 'user');
  if (tree.startFen !== START_FEN) {
    const pgn = `[FEN "${tree.startFen}"] ${moves.map((n) => n.san).join(' ')}`;
    return `https://lichess.org/analysis/pgn/${encodeURIComponent(pgn)}`;
  }
  const line = moves.map((n) => encodeURIComponent(n.san)).join('_');
  return `https://lichess.org/analysis/pgn/${line}#${ply}`;
}
