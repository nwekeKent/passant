import { Link } from '@tanstack/react-router';

import { placeInLine } from '@/lib/db';

import { useGuides, type CardLinesData } from '../api/use-lines';
import { commentsFor } from '../lib/line-comments';

/** After an opening card: what else is right, why, and which lines it's in. */
export function CardLines({
  card,
  lines,
  answer,
}: Omit<CardLinesData, 'before'> & { answer?: string }) {
  const { data: guides } = useGuides();
  const others = [card.answer!, ...(card.alsoGood ?? [])].filter(
    (san) => san !== answer,
  );
  // Each line may get here by other moves, so sooner or later.
  const places = lines.map((line) => ({
    line,
    place: placeInLine(line, card.positionKey, answer),
  }));
  const why = places
    .filter(({ line, place }) => line.moves[place] === answer)
    .map(({ line, place }) => commentsFor(line, guides)?.[place])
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
          {places.map(({ line: { id, name }, place }) => (
            <li key={id}>
              <Link
                to="/study/lines/$lineId"
                params={{ lineId: String(id) }}
                search={{ ply: place + 1 }}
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
