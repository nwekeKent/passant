import { useDeferredValue, useId, useMemo, useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';

import { PageHeader } from '@/components/layouts/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { Textarea } from '@/components/ui/input';
import { parsePgn, type PgnGame } from '@/lib/chess/pgn';

import { useSaveGames } from '../api';
import { gameMeta, gameTitle, moveCount } from '@/lib/chess/game-info';

/** Enough to choose from without drawing thousands of rows. */
const MAX_ROWS = 200;

export function PastePgnPage() {
  const id = useId();
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const deferred = useDeferredValue(text);
  const games = useMemo(() => parsePgn(deferred), [deferred]);
  const readable = games.filter((game) => game.problems.length === 0);
  const unreadable = games.length - readable.length;
  const save = useSaveGames();

  function importGames(chosen: PgnGame[]) {
    save.mutate(chosen, {
      onSuccess: ({ ids, added }) => {
        if (chosen.length === 1) {
          if (added === 0) toast('You already have this game.');
          void navigate({
            to: '/analysis/$gameId',
            params: { gameId: String(ids[0]) },
          });
          return;
        }
        const known = ids.length - added;
        toast(
          `Imported ${added} ${added === 1 ? 'game' : 'games'}.` +
            (known ? ` ${known} you already had.` : ''),
        );
        void navigate({ to: '/analysis' });
      },
      onError: () => toast("The games couldn't be saved on this device."),
    });
  }

  const busy = save.isPending || text !== deferred;

  return (
    <>
      <PageHeader
        title="Paste a PGN"
        breadcrumb={
          <Link to="/analysis" className="hover:underline">
            Analysis
          </Link>
        }
      />
      <div className="grid gap-[22px] p-6 desk:p-7 lg:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor={id} className="font-semibold">
            PGN or moves
          </label>
          <Textarea
            id={id}
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="1. e4 e5 2. Nf3 Nc6 …"
            spellCheck={false}
            className="h-[min(460px,50dvh)] resize-y font-mono text-notation"
          />
          <p className="text-meta text-muted-foreground">
            Comments, variations and several games at once are fine. It stays on
            this device.
          </p>
        </div>

        <section aria-label="What was read" className="flex flex-col gap-3">
          {games.length === 0 ? (
            <p className="text-dim lg:mt-7">
              The games show up here as soon as you paste.
            </p>
          ) : (
            <>
              <Card className="overflow-hidden lg:mt-7">
                <CardHeader
                  title={
                    games.length === 1
                      ? '1 game read'
                      : `${games.length} games read`
                  }
                  meta={unreadable > 0 && `${unreadable} with problems`}
                />
                <ul className="relative max-h-[min(520px,60dvh)] divide-y divide-line-soft overflow-y-auto">
                  {games.slice(0, MAX_ROWS).map((game, i) => (
                    <GameRow
                      key={i}
                      game={game}
                      onImport={
                        games.length > 1 ? () => importGames([game]) : undefined
                      }
                      disabled={busy}
                    />
                  ))}
                </ul>
                {games.length > MAX_ROWS && (
                  <p className="border-t border-line-soft px-4 py-3 text-meta text-muted-foreground">
                    Showing the first {MAX_ROWS}. Importing takes them all.
                  </p>
                )}
              </Card>
              {readable.length > 0 && (
                <Button
                  variant="primary"
                  className="self-start"
                  disabled={busy}
                  onClick={() => importGames(readable)}
                >
                  {games.length === 1
                    ? 'Open on the board'
                    : unreadable > 0
                      ? `Import ${readable.length} without problems`
                      : 'Import all'}
                </Button>
              )}
            </>
          )}
        </section>
      </div>
    </>
  );
}

function GameRow({
  game,
  onImport,
  disabled,
}: {
  game: PgnGame;
  onImport?: () => void;
  disabled: boolean;
}) {
  const ok = game.problems.length === 0;
  const title = gameTitle(game.headers);
  return (
    <li className="flex flex-col gap-2 px-4 py-3">
      <div className="flex items-baseline gap-2.5">
        <span className={ok ? 'text-ok' : 'text-error'} aria-hidden>
          {ok ? '✓' : '✗'}
        </span>
        <span className="sr-only">{ok ? 'Read:' : 'Has problems:'}</span>
        <div className="min-w-0">
          <p className="font-semibold">{title}</p>
          <p className="text-meta text-muted-foreground">
            {[gameMeta(game.headers), moveCount(game.tree)]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
        {ok && onImport && (
          <Button
            size="sm"
            className="ml-auto self-center"
            aria-label={`Import ${title}`}
            disabled={disabled}
            onClick={onImport}
          >
            Import
          </Button>
        )}
      </div>
      {game.problems.map((problem, i) => (
        <div key={i} className="ml-5 text-error">
          <p>
            <span className="font-semibold">Line {problem.line}:</span>{' '}
            {problem.message}
          </p>
          {problem.text && (
            <p className="truncate font-mono text-data text-dim">
              {problem.text}
            </p>
          )}
        </div>
      ))}
    </li>
  );
}
