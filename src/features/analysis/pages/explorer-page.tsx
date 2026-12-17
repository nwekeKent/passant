import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';

import { BoardWorkspace, EngineToggle } from '@/components/chess';
import { PageHeader } from '@/components/layouts/page-header';
import { PositionNotes, SavePosition, useBoardNotes } from '@/features/notes';
import { PractiseLine } from '@/features/study';
import { useLine, type LineSearch } from '@/hooks';
import { getNode } from '@/lib/chess/move-tree';

import { Explorer } from '../components/explorer';

/** The opening explorer from the starting position (A3). */
export function ExplorerPage({ search }: { search: LineSearch }) {
  const navigate = useNavigate();
  const [engineOn, setEngineOn] = useState(false);
  const line = useLine(
    search,
    (next, { replace }) =>
      void navigate({
        to: '/analysis/explorer',
        search: { line: next.line || undefined, ply: next.ply },
        replace,
      }),
  );
  const current = getNode(line.tree, line.currentId);
  const fen = current?.fenAfter ?? line.tree.startFen;
  const { notes, board, drawn, clearDrawn } = useBoardNotes(fen);
  return (
    <>
      <PageHeader
        title="Opening explorer"
        breadcrumb={
          <Link to="/analysis" className="hover:underline">
            Analysis
          </Link>
        }
        actions={
          <>
            <EngineToggle on={engineOn} onChange={setEngineOn} />
            <SavePosition
              fen={fen}
              move={current}
              source={{}}
              drawn={drawn}
              onSaved={clearDrawn}
            />
          </>
        }
      />
      <BoardWorkspace
        {...line}
        {...board}
        engineOn={engineOn}
        before={<Explorer {...line} />}
      >
        <PositionNotes notes={notes} drawn={drawn} onSaved={clearDrawn} />
        <PractiseLine {...line} />
      </BoardWorkspace>
    </>
  );
}
