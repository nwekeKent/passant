import { Fragment } from 'react';

import { formatMoves } from '@/lib/openings/catalog';

/** "1.e4 e5 2.Nf3", without breaking a line inside a move ("O-O"). */
export function LineMoves({ moves }: { moves: string[] }) {
  return formatMoves(moves)
    .split(' ')
    .map((move, i) => (
      <Fragment key={i}>
        {i > 0 && ' '}
        <span className="whitespace-nowrap">{move}</span>
      </Fragment>
    ));
}
