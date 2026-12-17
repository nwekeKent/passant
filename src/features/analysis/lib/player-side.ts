import { playerId, type Game, type Player } from '@/lib/db';

/**
 * The side to look at an imported game from: yours, or the side of the player
 * it was imported for. White when it's neither's, or both's.
 */
export function playerSide(
  { source, headers }: Pick<Game, 'source' | 'headers'>,
  players: Pick<Player, 'id' | 'isMe'>[],
): 'white' | 'black' {
  if (source !== 'lichess') return 'white';
  const rank = (name = '') => {
    const player = players.find(({ id }) => id === playerId(name));
    return player ? (player.isMe ? 2 : 1) : 0;
  };
  return rank(headers.Black) > rank(headers.White) ? 'black' : 'white';
}

/** The side you played, if it was you. */
export function yourSide(
  { source, headers }: Pick<Game, 'source' | 'headers'>,
  players: Pick<Player, 'id' | 'isMe'>[],
): 'white' | 'black' | undefined {
  const me = players.find((player) => player.isMe);
  if (source !== 'lichess' || !me) return undefined;
  if (playerId(headers.White ?? '') === me.id) return 'white';
  if (playerId(headers.Black ?? '') === me.id) return 'black';
  return undefined;
}
