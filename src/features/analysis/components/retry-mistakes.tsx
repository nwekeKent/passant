import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { SolveBoard } from '@/components/chess';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';

import { useAddMistakes } from '../api';
import type { MistakeToRetry } from '../lib/read-review';

type RetryMistakesProps = {
  gameId: number;
  mistakes: MistakeToRetry[];
  onClose: () => void;
};

/**
 * Each mistake again, from just before it (G3). The better move is nowhere on
 * screen until it's found or asked for.
 */
export function RetryMistakes({
  gameId,
  mistakes,
  onClose,
}: RetryMistakesProps) {
  const [at, setAt] = useState(0);
  const [found, setFound] = useState<ReadonlyMap<string, boolean>>(new Map());
  const mistake = mistakes[at];

  if (!mistake) {
    return (
      <Keep
        gameId={gameId}
        mistakes={mistakes}
        found={found}
        onClose={onClose}
      />
    );
  }
  const done = found.has(mistake.id);
  return (
    <SolveBoard
      key={mistake.id}
      takeFocus
      before={mistake.before}
      mistake={mistake.playedUci}
      problem={{
        fen: mistake.fen,
        moves: [mistake.answer],
        alsoGood: mistake.alsoGood,
      }}
      onEnd={({ missed }) => setFound(new Map(found).set(mistake.id, !missed))}
    >
      <Card>
        <CardHeader title={`Mistake ${at + 1} of ${mistakes.length}`} />
        <CardBody className="flex flex-col items-start gap-3">
          <p>
            <span className="font-mono font-semibold">{mistake.played}</span>{' '}
            was played here{!done && ', the red arrow. Find something better'}.
          </p>
          {done && (
            <p>
              The engine's choice: <Sans moves={[mistake.answer]} />
              {mistake.alsoGood.length > 0 && (
                <>
                  . About as good: <Sans moves={mistake.alsoGood} />
                </>
              )}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button
              variant={done ? 'primary' : 'secondary'}
              onClick={() => setAt(at + 1)}
            >
              {!done
                ? 'Skip'
                : at + 1 < mistakes.length
                  ? 'Next mistake'
                  : 'Finish'}
            </Button>
            <Button variant="ghost" onClick={onClose}>
              Back to the game
            </Button>
          </div>
        </CardBody>
      </Card>
    </SolveBoard>
  );
}

function Sans({ moves }: { moves: string[] }) {
  return <span className="font-mono font-semibold">{moves.join(', ')}</span>;
}

/** Choose which ones to practise. Those that weren't found are ticked. */
function Keep({
  gameId,
  mistakes,
  found,
  onClose,
}: RetryMistakesProps & { found: ReadonlyMap<string, boolean> }) {
  const add = useAddMistakes(gameId);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const [kept, setKept] = useState<ReadonlySet<string>>(
    () => new Set(mistakes.filter((m) => !found.get(m.id)).map((m) => m.id)),
  );
  const right = mistakes.filter((m) => found.get(m.id)).length;

  function toggle(id: string) {
    const next = new Set(kept);
    if (!next.delete(id)) next.add(id);
    setKept(next);
  }

  return (
    <div className="max-w-2xl p-4 desk:p-7 sm:p-6">
      <h2
        ref={heading}
        tabIndex={-1}
        className="font-serif text-[18px] font-semibold outline-none"
      >
        You found {right} of {mistakes.length}
      </h2>
      <p className="mt-1 mb-4 text-dim">
        Choose the ones to practise. They come back in Study from tomorrow.
      </p>
      <Card>
        <ul className="divide-y divide-line-soft">
          {mistakes.map(({ id, played }) => (
            <li key={id}>
              <label className="flex min-h-11 items-center gap-3 px-4 py-2">
                <input
                  type="checkbox"
                  checked={kept.has(id)}
                  onChange={() => toggle(id)}
                  className="size-4 accent-primary"
                />
                <span>
                  Instead of{' '}
                  <span className="font-mono font-semibold">{played}</span>
                </span>
                <span className="ml-auto text-meta text-muted-foreground">
                  {found.get(id)
                    ? '✓ Found'
                    : found.has(id)
                      ? '✗ Missed'
                      : '– Skipped'}
                </span>
              </label>
            </li>
          ))}
        </ul>
      </Card>
      <div className="mt-5 flex flex-wrap gap-2">
        <Button
          variant="primary"
          disabled={kept.size === 0 || add.isPending}
          onClick={() =>
            add.mutate(
              mistakes.filter((m) => kept.has(m.id)),
              {
                onSuccess: (added) => {
                  toast(
                    added === 0
                      ? 'You already practise these.'
                      : `${added} added to Study.`,
                  );
                  onClose();
                },
                onError: () => toast("They couldn't be saved on this device."),
              },
            )
          }
        >
          Add {kept.size || ''} to Study
        </Button>
        <Button variant="ghost" onClick={onClose}>
          Back to the game
        </Button>
      </div>
    </div>
  );
}
