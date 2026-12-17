import {
  Chess,
  castlingSide,
  normalizeMove,
  type Position,
} from 'chessops/chess';
import { chessgroundDests } from 'chessops/compat';
import { INITIAL_FEN, makeFen, parseFen } from 'chessops/fen';
import { makeSanAndPlay, parseSan } from 'chessops/san';
import type { Move, NormalMove, SquareName } from 'chessops/types';
import { kingCastlesTo, makeSquare, makeUci, parseUci } from 'chessops/util';

/**
 * The only place the app talks to chessops about positions. `Pos` values are
 * treated as immutable: every function here returns a new one.
 */
export type Pos = Position;

export type Side = 'white' | 'black';

export const START_FEN = INITIAL_FEN;

export type PlayedMove = { pos: Pos; uci: string; san: string };
export type PlayResult = PlayedMove | { error: string };

/** Parse a FEN. Throws on a malformed FEN or an impossible position. */
export function fromFen(fen: string): Pos {
  return parseFen(fen)
    .chain((setup) => Chess.fromSetup(setup))
    .unwrap(
      (pos) => pos,
      (error) => {
        throw new Error(`Not a legal position: ${error.message}`);
      },
    );
}

export function toFen(pos: Pos): string {
  return makeFen(pos.toSetup());
}

/** Standard UCI: castling as the king's two-square move (e1g1, not e1h1). */
function toUci(pos: Pos, move: Move): string {
  const side = castlingSide(pos, move);
  if (side && 'from' in move) {
    return makeSquare(move.from) + makeSquare(kingCastlesTo(pos.turn, side));
  }
  return makeUci(move);
}

function playMove(pos: Pos, move: Move): PlayedMove {
  const uci = toUci(pos, move);
  const next = pos.clone();
  const san = makeSanAndPlay(next, move);
  return { pos: next, uci, san };
}

/** Play a SAN move, or report that it isn't legal here. */
export function play(pos: Pos, san: string): PlayResult {
  const move = parseSan(pos, san);
  if (!move || !('from' in move)) return { error: `${san} isn't legal here` };
  return playMove(pos, move);
}

/** Play a UCI move. Accepts both castling notations (e1g1 and e1h1). */
export function playUci(pos: Pos, uci: string): PlayResult {
  const parsed = parseUci(uci);
  if (parsed && 'from' in parsed) {
    const move = normalizeMove(pos, parsed);
    if (pos.isLegal(move)) return playMove(pos, move);
  }
  return { error: `${uci} isn't legal here` };
}

export function legalMoves(pos: Pos): { uci: string; san: string }[] {
  const moves: { uci: string; san: string }[] = [];
  for (const [from, dests] of pos.allDests()) {
    const isPawn = pos.board.pawn.has(from);
    for (const to of dests) {
      const promotes = isPawn && (to < 8 || to >= 56);
      const options: NormalMove[] = promotes
        ? (['queen', 'rook', 'bishop', 'knight'] as const).map((promotion) => ({
            from,
            to,
            promotion,
          }))
        : [{ from, to }];
      for (const move of options) {
        const { uci, san } = playMove(pos, move);
        moves.push({ uci, san });
      }
    }
  }
  return moves;
}

/** Legal destinations by square, in the shape the board wants. */
export function legalDests(pos: Pos): Map<SquareName, SquareName[]> {
  return chessgroundDests(pos);
}

export type GameEnd = 'checkmate' | 'stalemate' | 'insufficient';

export function gameEnd(pos: Pos): GameEnd | undefined {
  if (pos.isCheckmate()) return 'checkmate';
  if (pos.isStalemate()) return 'stalemate';
  if (pos.isInsufficientMaterial()) return 'insufficient';
  return undefined;
}

/** Ply counter of the position itself: 0 before White's first move. */
export function plyOf(pos: Pos): number {
  return (pos.fullmoves - 1) * 2 + (pos.turn === 'white' ? 0 : 1);
}
