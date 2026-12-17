import { Link } from '@tanstack/react-router';

import { Button, buttonVariants } from '@/components/ui/button';
import type { ImportProgress } from '@/lib/games/import';
import {
  dismissGameImport,
  stopGameImport,
  type GameImport,
} from '@/store/game-import-store';

const plural = (count: number, one: string, many: string) =>
  `${count.toLocaleString('en')} ${count === 1 ? one : many}`;
const gamesText = (count: number) => plural(count, 'game', 'games');

/** What was left out and why. Nothing is dropped without saying so. */
function describeSkipped({ skipped }: ImportProgress): string | undefined {
  const { variants, empty, unreadable } = skipped;
  const reasons = [
    variants > 0 &&
      plural(variants, 'variant such as Chess960', 'variants such as Chess960'),
    empty > 0 && `${empty} without moves`,
    unreadable > 0 && `${unreadable} that couldn't be read`,
  ].filter(Boolean);
  return reasons.length ? `Left out: ${reasons.join(', ')}.` : undefined;
}

function summary({ state, progress, name, kind, error }: GameImport): string {
  const added = gamesText(progress.added);
  if (state === 'running') {
    return progress.received === 0
      ? `Asking Lichess for ${name}'s games…`
      : `${added} of ${name}'s added so far…`;
  }
  if (state === 'stopped') return `Stopped. ${added} added.`;
  if (state === 'failed') {
    return progress.added > 0
      ? `${error} ${added} added before that are kept.`
      : error!;
  }
  if (progress.added > 0) return `${added} of ${name}'s added.`;
  return progress.received > 0 || kind !== 'latest'
    ? `Nothing new: you already have these games of ${name}'s.`
    : `${name} has no games at these speeds.`;
}

export function ImportStatus({ current }: { current: GameImport }) {
  const { state, progress, playerId } = current;
  const running = state === 'running';
  const failed = state === 'failed';
  const skipped = describeSkipped(progress);
  return (
    <div
      className={
        failed
          ? 'rounded-md border border-error/30 bg-error/10 p-4'
          : 'rounded-md border border-info/30 bg-info/10 p-4'
      }
    >
      {/* Read out when it ends, not at every batch. */}
      <p aria-live="polite" aria-busy={running} className="font-medium">
        {failed && <span className="text-error">✗ </span>}
        {summary(current)}
      </p>
      {skipped && <p className="mt-1 text-dim">{skipped}</p>}
      <div className="mt-3 flex flex-wrap gap-2">
        {running ? (
          <Button size="sm" onClick={stopGameImport}>
            Stop
          </Button>
        ) : (
          <>
            {progress.added > 0 && (
              <Link
                to="/analysis"
                search={{ player: playerId }}
                className={buttonVariants({ size: 'sm' })}
              >
                See the games
              </Link>
            )}
            <Button size="sm" variant="ghost" onClick={dismissGameImport}>
              Close
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
