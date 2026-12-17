import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';

import { BoardWorkspace, EngineToggle, SolveBoard } from '@/components/chess';
import { PageHeader } from '@/components/layouts/page-header';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { PositionNotes, SavePosition, useBoardNotes } from '@/features/notes';
import { useMoveTree, type MoveSearch } from '@/hooks';
import { movesToTree } from '@/lib/chess/line';
import { getNode, mainLine, moveLabel } from '@/lib/chess/move-tree';
import { START_FEN } from '@/lib/chess/position';
import type { Solve } from '@/lib/chess/solve';
import type { Line } from '@/lib/db';

import { useGuides, useLearnedLine, useRemoveLine } from '../api';
import { commentsFor } from '../lib/line-comments';

export type LinePageSearch = MoveSearch & {
  /** Playing it from memory, not going through it. */
  play?: true;
};

/** A line you're learning: go through it, then play it (S5). */
export function LinePage({
  id,
  search,
}: {
  id: number;
  search: LinePageSearch;
}) {
  const line = useLearnedLine(id);
  if (line === undefined) return null;
  if (line === null) {
    return (
      <>
        <PageHeader title="Line not found" />
        <div className="p-6 desk:p-7">
          <p className="mb-4 text-dim">You're not learning this line.</p>
          <Link
            to="/study/openings"
            className={buttonVariants({ variant: 'primary' })}
          >
            See all openings
          </Link>
        </div>
      </>
    );
  }
  return search.play ? (
    <Play key={line.id} line={line} />
  ) : (
    <GoThrough key={line.id} line={line} search={search} />
  );
}

const crumb = (
  <Link to="/study/openings" className="hover:underline">
    Openings
  </Link>
);

function GoThrough({ line, search }: { line: Line; search: MoveSearch }) {
  const navigate = useNavigate();
  const { data: guides } = useGuides();
  const [engineOn, setEngineOn] = useState(false);
  const params = { lineId: String(line.id) };
  const moves = useMoveTree({
    initialTree: movesToTree(line.moves),
    search,
    onNavigate: (next, { replace }) =>
      void navigate({
        to: '/study/lines/$lineId',
        params,
        search: next,
        replace,
      }),
    // Other moves can be tried, but they're not part of the line.
    onSave: () => {},
  });
  const current = getNode(moves.tree, moves.currentId);
  const fen = current?.fenAfter ?? moves.tree.startFen;
  const { notes, board, drawn, clearDrawn } = useBoardNotes(fen);
  const place = mainLine(moves.tree).findIndex((n) => n.id === current?.id);
  const guide = guides?.find(({ id }) => id === line.guide);
  const comment = commentsFor(line, guides)?.[place];

  return (
    <>
      <PageHeader
        title={line.name}
        breadcrumb={crumb}
        actions={
          <>
            <EngineToggle on={engineOn} onChange={setEngineOn} />
            <SavePosition
              variant="secondary"
              fen={fen}
              move={current}
              source={{}}
              drawn={drawn}
              onSaved={clearDrawn}
            />
            <Link
              to="/study/lines/$lineId"
              params={params}
              search={{ play: true }}
              className={buttonVariants({ variant: 'primary' })}
            >
              Play it from memory
            </Link>
          </>
        }
      />
      <BoardWorkspace
        {...moves}
        {...board}
        engineOn={engineOn}
        startFrom={line.side}
        before={
          guide && (
            <Card>
              <CardHeader
                title={current ? 'About this move' : `The ${guide.name}`}
              />
              <CardBody>
                {/* Read out as you step, like the move itself. */}
                <p role="status" className="min-h-10">
                  {current ? (
                    comment ? (
                      <>
                        <span className="font-mono font-semibold">
                          {moveLabel(current)}
                        </span>{' '}
                        {comment}
                      </>
                    ) : (
                      <span className="text-dim">
                        {place === -1
                          ? "This move isn't part of the line."
                          : 'Nothing special here. Step on.'}
                      </span>
                    )
                  ) : (
                    guide[line.side]
                  )}
                </p>
              </CardBody>
            </Card>
          )
        }
      >
        <PositionNotes notes={notes} drawn={drawn} onSaved={clearDrawn} />
        <StopLearning line={line} />
      </BoardWorkspace>
    </>
  );
}

function StopLearning({ line }: { line: Line }) {
  const navigate = useNavigate();
  const remove = useRemoveLine();
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <Button
        variant="ghost"
        size="sm"
        className="self-end"
        onClick={() => setAsking(true)}
      >
        Stop learning this line
      </Button>
    );
  }
  return (
    <div role="alert" className="rounded-md border border-error/30 p-3">
      <p className="mb-3">
        Stop learning this line? Its practice cards and their history go too,
        except those another line uses. This can't be undone.
      </p>
      <div className="flex gap-2">
        <Button autoFocus onClick={() => setAsking(false)}>
          Keep it
        </Button>
        <Button
          variant="danger"
          disabled={remove.isPending}
          onClick={() =>
            // A promise: this page is gone as soon as the line is.
            void remove.mutateAsync(line.id).then(
              () => {
                toast(`Stopped learning ${line.name}.`);
                void navigate({ to: '/study/openings' });
              },
              () => toast("The line couldn't be removed."),
            )
          }
        >
          Stop learning
        </Button>
      </div>
    </div>
  );
}

function Play({ line }: { line: Line }) {
  const [round, setRound] = useState(0);
  const [end, setEnd] = useState<Solve>();
  return (
    <>
      <PageHeader
        // Its name can give a move away, and may be the moves themselves.
        title={end ? line.name : 'Play it from memory'}
        breadcrumb={crumb}
        actions={
          <Link
            to="/study/lines/$lineId"
            params={{ lineId: String(line.id) }}
            className={buttonVariants()}
          >
            Go through it again
          </Link>
        }
      />
      <SolveBoard
        key={round}
        problem={{
          fen: START_FEN,
          moves: line.moves,
          opponentStarts: line.side === 'black',
        }}
        ask="Play the line from memory."
        takeFocus={round > 0}
        onEnd={setEnd}
      >
        <Card>
          <CardHeader title={end ? 'The whole line' : 'Your moves'} />
          <CardBody className="flex flex-col items-start gap-4">
            <p className="text-dim">
              {end
                ? end.missed
                  ? 'Some moves needed a second try. Play it once more while it is fresh.'
                  : 'Every move right. It comes back as practice cards.'
                : 'Play your moves. The other side answers by itself. A wrong move is taken back, so you can try again. The name of the line shows at the end.'}
            </p>
            {end && (
              <Button
                variant="primary"
                onClick={() => {
                  setEnd(undefined);
                  setRound(round + 1);
                }}
              >
                Play it again
              </Button>
            )}
          </CardBody>
        </Card>
      </SolveBoard>
    </>
  );
}
