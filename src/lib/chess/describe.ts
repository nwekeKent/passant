import type { Role } from 'chessops/types';
import { makeSquare } from 'chessops/util';

import { moveLabel, type MoveNode } from './move-tree';
import { fromFen } from './position';

const ROLE_BY_LETTER: Record<string, string> = {
  N: 'Knight',
  B: 'Bishop',
  R: 'Rook',
  Q: 'Queen',
  K: 'King',
};

/** A move in words for screen readers: "6.Be3. Bishop to e3." */
export function describeMove(
  node: Pick<MoveNode, 'san' | 'uci' | 'ply'>,
): string {
  const { san, uci } = node;
  let words: string;
  if (san.startsWith('O-O-O')) words = 'Castles queenside';
  else if (san.startsWith('O-O')) words = 'Castles kingside';
  else {
    const piece = ROLE_BY_LETTER[san[0]] ?? 'Pawn';
    words = `${piece} ${san.includes('x') ? 'takes on' : 'to'} ${uci.slice(2, 4)}`;
    const promotion = /=([NBRQ])/.exec(san)?.[1];
    if (promotion) {
      words += `, promotes to ${ROLE_BY_LETTER[promotion].toLowerCase()}`;
    }
  }
  if (san.endsWith('#')) words += ', checkmate';
  else if (san.endsWith('+')) words += ', check';
  return `${moveLabel(node)}. ${words}.`;
}

const ROLES: Role[] = ['king', 'queen', 'rook', 'bishop', 'knight', 'pawn'];

/** Every piece and whose move it is, as the board's text alternative. */
export function describePosition(fen: string): string {
  const pos = fromFen(fen);
  const side = (color: 'white' | 'black') =>
    ROLES.flatMap((role) => {
      const squares = [...pos.board.pieces(color, role)].map(makeSquare);
      if (squares.length === 0) return [];
      return `${role}${squares.length > 1 ? 's' : ''} ${squares.join(' ')}`;
    }).join(', ');
  const turn = pos.turn === 'white' ? 'White' : 'Black';
  return `${turn} to move. White: ${side('white')}. Black: ${side('black')}.`;
}
