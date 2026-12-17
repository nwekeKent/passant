import type { ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import type { MasterGame } from '@/lib/services/lichess/explorer';

export type ExplorerSource = 'masters' | 'yours';

const SOURCES = [
  { id: 'masters', name: 'Masters' },
  { id: 'yours', name: 'Your games' },
] as const;

/** Where the moves come from, the opening's name, and the moves (A3). */
export function ExplorerPanel({
  source,
  onSourceChange,
  opening,
  games,
  children,
}: {
  source: ExplorerSource;
  onSourceChange: (source: ExplorerSource) => void;
  opening?: string;
  /** How many games got to this position. */
  games?: number;
  children: ReactNode;
}) {
  return (
    <Card aria-label="Opening explorer">
      <div className="border-b border-line-soft px-4 py-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h2 className="font-semibold">Explorer</h2>
          <div role="group" aria-label="Games from" className="flex gap-1">
            {SOURCES.map(({ id, name }) => (
              <Button
                key={id}
                size="sm"
                variant={id === source ? 'secondary' : 'ghost'}
                aria-pressed={id === source}
                className={id === source ? 'bg-selection' : undefined}
                onClick={() => onSourceChange(id)}
              >
                {name}
              </Button>
            ))}
          </div>
        </div>
        {(opening || games !== undefined) && (
          <div className="mt-2 flex items-baseline gap-3">
            <p className="min-w-0 flex-1 font-serif text-book">{opening}</p>
            {games !== undefined && (
              <p className="shrink-0 text-meta text-muted-foreground">
                {games.toLocaleString('en')} {games === 1 ? 'game' : 'games'}
              </p>
            )}
          </div>
        )}
      </div>
      {children}
    </Card>
  );
}

/** Well-known games that got here, on Lichess. */
export function TopGames({ games }: { games: MasterGame[] }) {
  if (games.length === 0) return null;
  return (
    <div className="border-t border-line-soft py-2">
      <h3 className="px-4 pt-1 pb-1 eyebrow text-muted-foreground">
        Top games
      </h3>
      <ul>
        {games.map(({ id, white, black, result, year }) => (
          <li key={id}>
            <a
              // Master games live apart from Lichess's own.
              href={`https://lichess.org/import/master/${id}/white`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-9 items-center gap-3 px-4 py-1.5 -outline-offset-2 hover:bg-raised pointer-coarse:min-h-11"
            >
              <span className="min-w-0 flex-1">
                {white} – {black}
              </span>
              <span className="font-mono text-data">{result}</span>
              <span className="w-9 text-right font-mono text-data text-muted-foreground">
                {year}
              </span>
              <span className="sr-only">, on Lichess (new tab)</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
