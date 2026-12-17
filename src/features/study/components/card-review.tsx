import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { toast } from 'sonner';

import { Board, BoardLayout, SolveBoard } from '@/components/chess';
import { Button } from '@/components/ui/button';
import { Card as Panel, CardBody, CardHeader } from '@/components/ui/card';
import { NoteBody, SourceLink } from '@/features/notes';
import { moveLabel } from '@/lib/chess/move-tree';
import { fromFen } from '@/lib/chess/position';
import type { SolvedMove } from '@/lib/chess/solve';
import type { Card, NoteWithSource } from '@/lib/db';
import { previewIntervals } from '@/lib/study/scheduler';
import { useSettingsStore } from '@/store/settings-store';

import { useCardGame, useCardLines, useGradeCard } from '../api';
import { CardLines } from './card-lines';
import { GradeButtons } from './grade-buttons';
import { LineMoves } from './line-moves';
import { PuzzleFacts } from './puzzle-facts';
import { StopPractising } from './stop-practising';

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
  const mistake = card.kind === 'blunder';
  const opening = card.kind === 'opening';
  const game = useCardGame(card);
  const lines = useCardLines(card);

  const panels = (
    <>
      {!answer ? (
        <Panel>
          <CardHeader
            title={
              recall
                ? 'What did you note here?'
                : puzzle
                  ? 'A puzzle you missed'
                  : mistake
                    ? 'A mistake from a game'
                    : opening
                      ? 'A move from your openings'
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
              <>
                {lines && lines.before.length > 0 && (
                  <p>
                    <span className="text-dim">So far: </span>
                    <span className="font-mono">
                      <LineMoves moves={lines.before.map((m) => m.san)} />
                    </span>
                  </p>
                )}
                <p className="text-dim">
                  {puzzle
                    ? 'Play the whole line. The answer shows when you finish.'
                    : mistake
                      ? game?.played
                        ? `${moveLabel(game.played)} was played here, the red arrow. Find a better move.`
                        : 'A move went wrong here. Find a better one.'
                      : opening
                        ? 'Play the move from a line you are learning.'
                        : 'Play the move you saved. Your note shows afterwards.'}
                </p>
              </>
            )}
          </CardBody>
        </Panel>
      ) : (
        <>
          <Panel>
            <CardHeader
              title={
                puzzle
                  ? 'The puzzle'
                  : mistake
                    ? 'The better move'
                    : opening
                      ? 'Your opening'
                      : (note?.title ?? 'Untitled note')
              }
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
              {mistake && (
                <p className="text-dim">
                  The engine's choice:{' '}
                  <span className="font-mono">{card.answer}</span>
                  {card.alsoGood && (
                    <>
                      . About as good:{' '}
                      <span className="font-mono">
                        {card.alsoGood.join(', ')}
                      </span>
                    </>
                  )}
                </p>
              )}
              {lines && (
                <CardLines {...lines} answer={answer.moves.at(-1)?.san} />
              )}
              {game && (
                <p className="text-meta text-muted-foreground">
                  From{' '}
                  <Link
                    to="/analysis/$gameId"
                    params={{ gameId: String(game.id) }}
                    search={game.ply > 0 ? { ply: game.ply } : {}}
                    className="text-primary underline"
                  >
                    {game.title}
                  </Link>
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
            <h2 className="font-semibold">How well did you know it?</h2>
            <p className="mb-2 text-meta text-dim">
              This decides when you see it again.
            </p>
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
            <div className="mt-2 flex justify-end">
              <StopPractising
                cardId={card.id}
                disabled={grade.isPending || grade.isSuccess}
              />
            </div>
          </div>
        </>
      )}
    </>
  );

  if (recall) {
    return (
      <BoardLayout
        board={
          <Board
            fen={card.fen}
            orientation={fromFen(card.fen).turn}
            shapes={answer && note?.shapes}
            label="Position to recall"
          />
        }
      >
        {panels}
      </BoardLayout>
    );
  }
  return (
    <SolveBoard
      problem={
        puzzle
          ? { fen: puzzle.fen, moves: puzzle.moves, opponentStarts: true }
          : { fen: card.fen, moves: [card.answer!], alsoGood: card.alsoGood }
      }
      before={
        game?.before ??
        lines?.before.map((m) => ({ uci: m.uci, label: moveLabel(m) })).at(-1)
      }
      ask={opening ? "Play your line's next move." : undefined}
      mistake={game?.played?.uci}
      takeFocus={takeFocus}
      retry={!!puzzle}
      onEnd={({ played }) => setAnswer({ moves: played })}
    >
      {panels}
    </SolveBoard>
  );
}
