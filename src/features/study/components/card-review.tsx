import { useState } from 'react';
import { toast } from 'sonner';

import { Board, SolveBoard } from '@/components/chess';
import { Button } from '@/components/ui/button';
import { Card as Panel, CardBody, CardHeader } from '@/components/ui/card';
import { NoteBody, SourceLink } from '@/features/notes';
import { moveLabel } from '@/lib/chess/move-tree';
import { fromFen } from '@/lib/chess/position';
import type { SolvedMove } from '@/lib/chess/solve';
import type { Card, NoteWithSource } from '@/lib/db';
import { previewIntervals } from '@/lib/study/scheduler';
import { useSettingsStore } from '@/store/settings-store';

import { useGradeCard } from '../api';
import { GradeButtons } from './grade-buttons';
import { PuzzleFacts } from './puzzle-facts';

/** One card: answer first, then the explanation and a grade (S1). */
export function CardReview({
  card,
  note,
  takeFocus,
}: {
  /** It follows another card. */
  takeFocus: boolean;
  card: Card;
  note: NoteWithSource | null;
}) {
  const grade = useGradeCard();
  const [answer, setAnswer] = useState<{ moves: SolvedMove[] }>();
  // The promise on the buttons shouldn't shift while you decide.
  const [intervals] = useState(() =>
    previewIntervals(
      card.fsrs,
      Date.now(),
      useSettingsStore.getState().retention,
    ),
  );
  const { puzzle } = card;
  const recall = card.kind === 'recall-note';

  return (
    <div className="grid gap-[22px] p-4 desk:p-7 sm:p-6 lg:grid-cols-[minmax(0,548px)_minmax(360px,430px)]">
      {recall ? (
        <Board
          fen={card.fen}
          orientation={fromFen(card.fen).turn}
          shapes={answer && note?.shapes}
          label="Position to recall"
        />
      ) : (
        <SolveBoard
          problem={
            puzzle
              ? { fen: puzzle.fen, moves: puzzle.moves, opponentStarts: true }
              : { fen: card.fen, moves: [card.answer!] }
          }
          takeFocus={takeFocus}
          retry={!!puzzle}
          onEnd={({ played }) => setAnswer({ moves: played })}
        />
      )}

      <div className="flex min-w-0 flex-col gap-[18px]">
        {!answer ? (
          <Panel>
            <CardHeader
              title={
                recall
                  ? 'What did you note here?'
                  : puzzle
                    ? 'A puzzle you missed'
                    : 'Find the move'
              }
            />
            <CardBody className="flex flex-col items-start gap-4">
              {recall ? (
                <>
                  <p className="font-serif text-book">
                    {note?.title ?? 'Untitled note'}
                  </p>
                  <Button
                    variant="primary"
                    autoFocus
                    onClick={() => setAnswer({ moves: [] })}
                  >
                    Show note
                  </Button>
                </>
              ) : (
                <p className="text-dim">
                  {puzzle
                    ? 'Play the whole line. The answer shows when you finish.'
                    : 'Play the move you saved. Your note shows afterwards.'}
                </p>
              )}
            </CardBody>
          </Panel>
        ) : (
          <>
            <Panel>
              <CardHeader
                title={puzzle ? 'The puzzle' : (note?.title ?? 'Untitled note')}
              />
              <CardBody className="flex flex-col gap-3">
                {!puzzle && answer.moves.length > 0 && (
                  <p>
                    The move:{' '}
                    <span className="font-mono font-semibold">
                      {moveLabel(answer.moves.at(-1)!)}
                    </span>
                  </p>
                )}
                {puzzle && <PuzzleFacts puzzle={puzzle} />}
                {note?.body && <NoteBody text={note.body} />}
                {note?.source && (
                  <p className="text-meta text-muted-foreground">
                    From{' '}
                    <SourceLink
                      source={note.source}
                      className="text-primary underline"
                    >
                      {note.source.title}
                    </SourceLink>
                    {note.source.detail && `, ${note.source.detail}`}
                  </p>
                )}
              </CardBody>
            </Panel>
            <div>
              <h2 className="mb-2 font-semibold">How well did you know it?</h2>
              <GradeButtons
                intervals={intervals}
                // Stays off until the next card replaces this one.
                disabled={grade.isPending || grade.isSuccess}
                onGrade={(chosen) =>
                  grade.mutate(
                    { cardId: card.id, grade: chosen },
                    {
                      onError: () => toast("Your grade couldn't be saved."),
                    },
                  )
                }
              />
            </div>
          </>
        )}
      </div>
    </div>
  );
}
