import { useMemo } from 'react';

import { EvalGraph, MoveVerdict, ReviewSummary } from '@/components/chess';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { moveLabel } from '@/lib/chess/move-tree';
import type { Game } from '@/lib/db';
import type { Side } from '@/lib/chess/position';
import { countLabels, gameAccuracy } from '@/lib/review/classify';
import {
  startGameReview,
  stopGameReview,
  useGameReviewStore,
} from '@/store/game-review-store';

import { mistakesOf, sanOf, type ReadReview } from '../lib/read-review';

type ReviewPanelProps = {
  read: ReadReview;
  headers: Game['headers'];
  currentId: string | null;
  /** Which player you are, if either. */
  you?: Side;
  onSelect: (id: string | null) => void;
  /** Getting ready for a retry. */
  checking: boolean;
  onRetry: (side: Side) => void;
};

/** A finished review: accuracy, the graph, this move, and the mistakes. */
export function ReviewPanel({
  read,
  headers,
  currentId,
  you,
  onSelect,
  checking,
  onRetry,
}: ReviewPanelProps) {
  const { review, moves } = read;
  const sides = useMemo(() => {
    const side = (which: Side, name: string) => ({
      name,
      accuracy: gameAccuracy(review.positions, moves, which),
      counts: countLabels(moves, which),
      mistakes: mistakesOf(read, which).length,
    });
    return {
      white: side('white', nameOf(headers.White, 'White')),
      black: side('black', nameOf(headers.Black, 'Black')),
    };
  }, [read, review, moves, headers]);

  const index = moves.findIndex(({ node }) => node.id === currentId);
  const current = moves[index];
  const retry = (you ? [you] : (['white', 'black'] as const)).filter(
    (side) => sides[side].mistakes > 0,
  );

  return (
    <Card>
      <CardHeader
        title="Review"
        meta={review.opening && <span>{review.opening}</span>}
        className="py-2.5"
      />
      <CardBody className="flex flex-col gap-2.5 px-4 py-3">
        <ReviewSummary
          white={sides.white}
          black={sides.black}
          bestUnknown={review.source === 'lichess'}
        />
        <EvalGraph
          scores={review.positions.map(({ score }) => score)}
          labels={moves.map(({ node }) => moveLabel(node))}
          marks={moves.flatMap(({ node }, i) => {
            const mark = read.marks.get(node.id);
            return mark ? { ply: i + 1, mark } : [];
          })}
          ply={currentId === null ? 0 : index === -1 ? undefined : index + 1}
          onSelect={(ply) => onSelect(ply ? moves[ply - 1].node.id : null)}
        />
        <div className="min-h-5">
          {current ? (
            <MoveVerdict
              bestUnknown={review.source === 'lichess'}
              label={current.label}
              move={moveLabel(current.node)}
              better={current.better && sanOf(current.fen, current.better)}
            />
          ) : (
            <p className="text-dim">
              {currentId === null
                ? 'Step through the game to see what each move was worth.'
                : "This move isn't from the game."}
            </p>
          )}
        </div>
        {retry.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {retry.map((side) => (
              <Button
                key={side}
                size="sm"
                disabled={checking}
                onClick={() => onRetry(side)}
              >
                Retry {you ? 'your' : `${sides[side].name}'s`} mistakes (
                {sides[side].mistakes})
              </Button>
            ))}
            {checking && (
              <p role="status" className="self-center text-dim">
                Looking at the positions…
              </p>
            )}
          </div>
        ) : (
          <p className="text-dim">
            {you ? 'You made no mistakes' : 'Nobody made a mistake'} big enough
            to retry.
          </p>
        )}
        <p className="text-meta text-muted-foreground">
          {review.source === 'lichess'
            ? "From Lichess's analysis."
            : 'By the engine on this device.'}
        </p>
      </CardBody>
    </Card>
  );
}

const nameOf = (name: string | undefined, side: string) =>
  name && !/^[?\s]*$/.test(name) ? name : side;

/** A review that's going on, failed or was stopped. Nothing otherwise. */
export function ReviewProgress({ game }: { game: Game }) {
  const current = useGameReviewStore((s) => s.current);
  const here = current?.gameId === game.id ? current : undefined;
  const stopped = !here && game.review && !game.review.finishedAt;
  if (!here && !stopped) return null;
  const running = here?.state === 'running';
  const elsewhere = !here && current?.state === 'running';

  return (
    <Card>
      <CardHeader title="Review" className="py-2.5" />
      <CardBody className="flex flex-col items-start gap-3">
        {running ? (
          <>
            <p>
              {here.total
                ? `Going through the game: ${here.done} of ${here.total} positions`
                : 'Getting ready…'}
            </p>
            {here.total > 0 && game.source === 'lichess' && (
              <p className="text-meta text-muted-foreground">
                Lichess has no analysis of this game that Passant can get, so
                this device does it. You can also request one on Lichess, then
                stop and continue here.
              </p>
            )}
            <progress
              aria-label="Review progress"
              value={here.done}
              max={here.total || 1}
              className="h-1.5 w-full overflow-hidden rounded-full accent-primary"
            />
            <Button size="sm" onClick={stopGameReview}>
              Stop
            </Button>
          </>
        ) : (
          <>
            {here?.state === 'failed' ? (
              <p role="alert">
                <span className="text-error">✗</span> {here.error}. What was
                done is kept.
              </p>
            ) : (
              <p>The review isn't finished yet.</p>
            )}
            <Button
              size="sm"
              disabled={elsewhere}
              onClick={() => void startGameReview(game.id)}
            >
              Continue the review
            </Button>
            {elsewhere && (
              <p className="text-meta text-muted-foreground">
                Another game is being reviewed.
              </p>
            )}
          </>
        )}
      </CardBody>
    </Card>
  );
}
