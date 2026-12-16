import { useState } from 'react';
import { toast } from 'sonner';

import { SolveBoard } from '@/components/chess';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import type { Solve } from '@/lib/chess/solve';
import { nextPuzzle, type Puzzle, type Topic } from '@/lib/puzzles';

import { useSaveAttempt } from '../api';
import { PuzzleReview } from './puzzle-review';

type PuzzleRunProps = {
  puzzles: Puzzle[];
  topic?: Topic;
  /** When each puzzle was last tried. */
  seen: ReadonlyMap<string, number>;
};

/** One puzzle after another. Give it a key per level and topic. */
export function PuzzleRun({ puzzles, topic, seen }: PuzzleRunProps) {
  const save = useSaveAttempt();
  const [puzzle, setPuzzle] = useState(() =>
    nextPuzzle(puzzles, seen, { topic: topic?.id }),
  );
  const [done, setDone] = useState<Solve>();
  const [score, setScore] = useState({ solved: 0, missed: 0 });
  const [round, setRound] = useState(0);

  if (!puzzle) {
    return (
      <p className="p-6 text-dim desk:p-7">
        There are no puzzles on this topic at this level. Try another level.
      </p>
    );
  }

  function finish(solve: Solve) {
    setDone(solve);
    setScore(({ solved, missed }) =>
      solve.missed
        ? { solved, missed: missed + 1 }
        : { solved: solved + 1, missed },
    );
    save.mutate(
      { puzzle: puzzle!, solved: !solve.missed },
      { onError: () => toast("Your result couldn't be saved.") },
    );
  }

  const tally = score.solved + score.missed > 0 && (
    <p className="text-dim">
      This time: {score.solved} solved, {score.missed} missed
    </p>
  );

  if (done) {
    return (
      <PuzzleReview
        key={round}
        puzzle={puzzle}
        played={done.played}
        missed={done.missed}
        onNext={() => {
          setPuzzle(
            nextPuzzle(puzzles, seen, { topic: topic?.id, not: puzzle.id }),
          );
          setDone(undefined);
          setRound(round + 1);
        }}
      >
        {tally}
      </PuzzleReview>
    );
  }
  return (
    <div className="grid gap-[22px] p-4 desk:p-7 sm:p-6 lg:grid-cols-[minmax(0,548px)_minmax(360px,430px)]">
      <SolveBoard
        key={round}
        takeFocus={round > 0}
        problem={{
          fen: puzzle.fen,
          moves: puzzle.moves,
          opponentStarts: true,
        }}
        onEnd={finish}
      />
      <div>
        <Card>
          <CardHeader title={topic?.name ?? 'Any topic'} />
          <CardBody className="flex flex-col gap-3">
            <p className="text-dim">
              {topic
                ? 'Play the whole line. Replies are played for you.'
                : 'Play the whole line. The topic shows when you finish.'}
            </p>
            {tally}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
