import { Link } from '@tanstack/react-router';

import type { Line } from '@/lib/db';

/** Lines you're learning. */
export function LineList({ lines }: { lines: Line[] }) {
  return (
    <ul className="divide-y divide-line-soft rounded-lg border border-line bg-card">
      {lines.map(({ id, name, side, moves }) => (
        <li key={id}>
          <Link
            to="/study/lines/$lineId"
            params={{ lineId: String(id) }}
            className="flex min-h-14 flex-col justify-center px-4 py-2 -outline-offset-2 hover:bg-raised"
          >
            <span className="font-semibold">{name}</span>
            <span className="text-meta text-dim">
              You play {side === 'white' ? 'White' : 'Black'} ·{' '}
              {Math.ceil(moves.length / 2)}{' '}
              {moves.length > 2 ? 'moves' : 'move'}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
