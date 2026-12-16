import { Chess, IllegalSetup } from 'chessops/chess';
import { parseFen } from 'chessops/fen';

import { toFen } from './position';

/** Checking FENs and building positions by hand (B7). */

export type FenCheck = { fen: string } | { error: string };

const SETUP_ERRORS: Record<string, string> = {
  [IllegalSetup.Empty]: 'The board is empty.',
  [IllegalSetup.OppositeCheck]:
    "The side that just moved is in check, so it's the other side's turn.",
  [IllegalSetup.PawnsOnBackrank]:
    "Pawns can't stand on the first or last rank.",
  [IllegalSetup.Kings]: 'Each side needs exactly one king.',
};

const COUNT = ['no', 'one', 'two', 'three', 'four', 'five'];

function placementProblem(placement: string): string | undefined {
  const ranks = placement.split('/');
  if (ranks.length !== 8) {
    return `The board part needs 8 ranks separated by “/”; this has ${ranks.length}.`;
  }
  for (const [i, rank] of ranks.entries()) {
    const unknown = /[^pnbrqkPNBRQK1-8]/.exec(rank);
    if (unknown) return `“${unknown[0]}” isn't a piece (rank ${8 - i}).`;
    const squares = [...rank].reduce((n, c) => n + (Number(c) || 1), 0);
    if (squares !== 8) {
      return `Rank ${8 - i} has ${squares} squares instead of 8.`;
    }
  }
  for (const [letter, side] of [
    ['K', 'white'],
    ['k', 'black'],
  ]) {
    const kings = placement.split(letter).length - 1;
    if (kings !== 1) {
      const count = COUNT[kings] ?? String(kings);
      return `There ${kings === 0 ? 'is' : 'are'} ${count} ${side} king${kings === 0 ? '' : 's'}.`;
    }
  }
  return undefined;
}

/** The position in standard form, or exactly what's wrong with it. */
export function checkFen(input: string): FenCheck {
  const text = input.trim().replace(/\s+/g, ' ');
  if (!text) return { error: 'Paste a FEN.' };
  const [placement, turn = 'w'] = text.split(' ');
  const problem = placementProblem(placement);
  if (problem) return { error: problem };
  if (turn !== 'w' && turn !== 'b') {
    return { error: `The side to move should be “w” or “b”, not “${turn}”.` };
  }
  return parseFen(text)
    .chain((setup) => Chess.fromSetup(setup))
    .unwrap<FenCheck>(
      (pos) => ({ fen: toFen(pos) }),
      (error) => ({
        error: SETUP_ERRORS[error.message] ?? "This FEN can't be read.",
      }),
    );
}

export type CastlingRight = 'K' | 'Q' | 'k' | 'q';

export type Setup = {
  /** The first part of a FEN. */
  placement: string;
  turn: 'w' | 'b';
  castling: CastlingRight[];
};

export function setupFromFen(fen: string): Setup {
  const [placement, turn, castling] = fen.split(' ');
  return {
    placement,
    turn: turn === 'b' ? 'b' : 'w',
    castling: [...castling].filter((c): c is CastlingRight =>
      'KQkq'.includes(c),
    ),
  };
}

const RIGHTS: [CastlingRight, king: string, rook: string][] = [
  ['K', 'e1', 'h1'],
  ['Q', 'e1', 'a1'],
  ['k', 'e8', 'h8'],
  ['q', 'e8', 'a8'],
];

function toGrid(placement: string): (string | null)[][] {
  return placement
    .split('/')
    .map((rank) =>
      [...rank].flatMap((c) =>
        Number(c) ? Array<null>(Number(c)).fill(null) : [c],
      ),
    );
}

function at(square: string): [row: number, column: number] {
  return [8 - Number(square[1]), square.charCodeAt(0) - 97];
}

export function pieceAt(placement: string, square: string): string | null {
  const [row, column] = at(square);
  return toGrid(placement)[row][column];
}

/** Put a piece (a FEN letter) on a square, or clear it with null. */
export function withPiece(
  placement: string,
  square: string,
  piece: string | null,
): string {
  const grid = toGrid(placement);
  const [row, column] = at(square);
  grid[row][column] = piece;
  return grid
    .map((rank) =>
      rank
        .map((c) => c ?? ' ')
        .join('')
        .replace(/ +/g, (gap) => String(gap.length)),
    )
    .join('/');
}

/** Castling rights that the kings and rooks still allow. */
export function possibleCastling(placement: string): CastlingRight[] {
  return RIGHTS.filter(([right, king, rook]) => {
    const white = right === right.toUpperCase();
    return (
      pieceAt(placement, king) === (white ? 'K' : 'k') &&
      pieceAt(placement, rook) === (white ? 'R' : 'r')
    );
  }).map(([right]) => right);
}

/** Check a hand-made position. Impossible castling rights are left out. */
export function checkSetup({ placement, turn, castling }: Setup): FenCheck {
  const possible = possibleCastling(placement);
  const rights = possible.filter((r) => castling.includes(r)).join('') || '-';
  return checkFen(`${placement} ${turn} ${rights} - 0 1`);
}
