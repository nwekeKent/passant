import { useState, type ReactNode } from 'react';

import { BoardWorkspace, EngineToggle } from '@/components/chess';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { PositionNotes, SavePosition, useBoardNotes } from '@/features/notes';
import { useMoveTree, type MoveSearch } from '@/hooks';
import {
  addMove,
  createTree,
  getNode,
  type MoveTree,
  type NodeId,
} from '@/lib/chess/move-tree';
import { fromFen } from '@/lib/chess/position';
import type { SolvedMove } from '@/lib/chess/solve';
import type { Puzzle } from '@/lib/puzzles';

import { PuzzleFacts } from './puzzle-facts';

type PuzzleReviewProps = {
  puzzle: Puzzle;
  /** What was played, which may be another mate. */
  played: SolvedMove[];
  missed: boolean;
  onNext: () => void;
  children?: ReactNode;
};

/** The solver's side: the opponent moves first. */
const puzzleSide = (fen: string) =>
  fromFen(fen).turn === 'white' ? 'black' : 'white';

function treeOf(puzzle: Puzzle, played: SolvedMove[]) {
  let tree: MoveTree = createTree(puzzle.fen);
  let at: NodeId = null;
  for (const { uci } of played) {
    const added = addMove(tree, at, { uci });
    if ('error' in added) break;
    tree = added.tree;
    at = added.nodeId;
  }
  return { tree, end: at };
}

/** A finished puzzle on the full board: step through, use the engine, save it. */
export function PuzzleReview({
  puzzle,
  played,
  missed,
  onNext,
  children,
}: PuzzleReviewProps) {
  const [{ tree, end }] = useState(() => treeOf(puzzle, played));
  const [search, setSearch] = useState<MoveSearch>(
    end === null ? {} : { node: end },
  );
  const [engineOn, setEngineOn] = useState(false);
  const moves = useMoveTree({
    initialTree: tree,
    search,
    onNavigate: setSearch,
    // Moves tried here are for looking around, not for keeping.
    onSave: () => {},
  });
  const current = getNode(moves.tree, moves.currentId);
  const fen = current?.fenAfter ?? moves.tree.startFen;
  const { notes, board, drawn, clearDrawn } = useBoardNotes(fen);

  return (
    <BoardWorkspace
      {...moves}
      {...board}
      engineOn={engineOn}
      startFrom={puzzleSide(puzzle.fen)}
      before={
        <Card>
          <CardHeader
            title={
              missed ? (
                'Missed. It comes back tomorrow.'
              ) : (
                <span className="text-ok">✓ Solved</span>
              )
            }
          />
          <CardBody className="flex flex-col gap-3">
            <PuzzleFacts puzzle={puzzle} />
            <div className="flex flex-wrap gap-2">
              <Button variant="primary" autoFocus onClick={onNext}>
                Next puzzle
              </Button>
              <SavePosition
                variant="secondary"
                fen={fen}
                move={current}
                source={{}}
                drawn={drawn}
                onSaved={clearDrawn}
              />
              <EngineToggle on={engineOn} onChange={setEngineOn} />
            </div>
            {children}
          </CardBody>
        </Card>
      }
    >
      <PositionNotes notes={notes} drawn={drawn} onSaved={clearDrawn} />
    </BoardWorkspace>
  );
}
