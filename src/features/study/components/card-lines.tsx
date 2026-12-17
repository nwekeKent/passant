import { Link } from '@tanstack/react-router';

import { useGuides, type CardLinesData } from '../api/use-lines';
import { commentsFor } from '../lib/line-comments';

/** After an opening card: what else is right, why, and which lines it's in. */
export function CardLines({
  card,
  lines,
  before,
  answer,
}: CardLinesData & { answer?: string }) {
  const { data: guides } = useGuides();
  const others = [card.answer!, ...(card.alsoGood ?? [])].filter(
    (san) => san !== answer,
  );
  const why = lines
    .filter((line) => line.moves[before.length] === answer)
    .map((line) => commentsFor(line, guides)?.[before.length])
    .find(Boolean);
  return (
    <>
      {why && <p>{why}</p>}
      {others.length > 0 && (
        <p className="text-dim">
          Also in your lines:{' '}
          <span className="font-mono">{others.join(', ')}</span>
        </p>
      )}
      <div className="text-meta text-muted-foreground">
        <p>From {lines.length === 1 ? 'this line' : 'these lines'}:</p>
        <ul>
          {lines.map(({ id, name }) => (
            <li key={id}>
              <Link
                to="/study/lines/$lineId"
                params={{ lineId: String(id) }}
                search={{ ply: before.length + 1 }}
                className="text-primary underline"
              >
                {name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
