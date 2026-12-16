import { Button } from '@/components/ui/button';
import { moveNumber, type MoveNode } from '@/lib/chess/move-tree';

export type GuessOutcome = {
  right: boolean;
  /** The book's move, and the one that was tried. */
  book: Pick<MoveNode, 'ply' | 'san'>;
  tried: string;
};

type GuessPromptProps = {
  /** Who is to move. Left out once there's nothing to guess. */
  side?: 'white' | 'black';
  /** How the last guess went. */
  outcome?: GuessOutcome;
  score: { right: number; asked: number };
  onReveal: () => void;
  /** Put the move that was tried on the board, for the engine's view of it. */
  onLook?: () => void;
};

/** Asks for the book's next move, and says how the last guess went (B5). */
export function GuessPrompt({
  side,
  outcome,
  score,
  onReveal,
  onLook,
}: GuessPromptProps) {
  if (!side && !outcome) return null;
  const colour = side === 'white' ? 'White' : 'Black';
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md bg-selection px-4 py-3">
      <div role="status" className="min-w-0 flex-1 basis-48">
        {outcome && (
          <p>
            {outcome.right ? (
              <span className="font-semibold text-ok">
                ✓ That's the book move
              </span>
            ) : (
              <>
                The book plays{' '}
                <span className="font-mono font-semibold">
                  {moveNumber(outcome.book)}
                  {outcome.book.san}
                </span>
                , not{' '}
                <s className="font-mono text-dim">
                  <span className="sr-only">your move </span>
                  {outcome.tried}
                </s>
              </>
            )}
          </p>
        )}
        {side && (
          <p className="font-semibold">Your move: what does {colour} play?</p>
        )}
        {score.asked > 0 && (
          <p className="text-meta text-dim">
            {score.right} of {score.asked} since you opened the book
          </p>
        )}
      </div>
      <div className="flex gap-2">
        {onLook && <Button onClick={onLook}>Look at my move</Button>}
        {side && <Button onClick={onReveal}>Reveal</Button>}
      </div>
    </div>
  );
}
