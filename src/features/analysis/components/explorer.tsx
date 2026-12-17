import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { TreeStructureIcon } from '@phosphor-icons/react';

import {
  ExplorerPanel,
  MoveScores,
  TopGames,
  type ExplorerSource,
} from '@/components/chess';
import { Button, buttonVariants } from '@/components/ui/button';
import { usePlayers, useReport, type PlayerWithCount } from '@/features/games';
import { useOpeningName, type MoveTreeState } from '@/hooks';
import { getNode, moveNumber, pathTo } from '@/lib/chess/move-tree';
import { positionKey } from '@/lib/chess/position-key';
import type { Side } from '@/lib/chess/position';
import {
  LoginNeededError,
  OfflineError,
  type MastersReport,
} from '@/lib/services/lichess/explorer';
import { RateLimitedError } from '@/lib/services/queue';

import { useMasters } from '../api';

export function ExplorerToggle({
  on,
  onChange,
}: {
  on: boolean;
  onChange: (on: boolean) => void;
}) {
  return (
    <Button aria-pressed={on} onClick={() => onChange(!on)}>
      <TreeStructureIcon aria-hidden />
      {on ? 'Hide explorer' : 'Show explorer'}
    </Button>
  );
}

type ExplorerProps = Pick<MoveTreeState, 'tree' | 'currentId' | 'playMove'> & {
  /** The side whose games of yours to show first. */
  side?: Side;
};

/** What's been played from the position on the board (A3). */
export function Explorer({
  tree,
  currentId,
  playMove,
  side: firstSide = 'white',
}: ExplorerProps) {
  const [source, setSource] = useState<ExplorerSource>('masters');
  const [side, setSide] = useState(firstSide);
  const current = getNode(tree, currentId);
  const fen = current?.fenAfter ?? tree.startFen;
  const opening = useOpeningName(tree.startFen, pathTo(tree, currentId));
  const masters = useMasters(fen, source === 'masters');
  const players = usePlayers();
  const you = players?.filter(({ isMe, games }) => isMe && games > 0);
  const shared = {
    // Counts from the position, which may not be the start of a game.
    number: moveNumber({ ply: plyAfter(fen) }),
    onPlay: (san: string) => void playMove({ san }),
  };

  return (
    <ExplorerPanel
      source={source}
      onSourceChange={setSource}
      opening={opening}
      games={
        source === 'masters' ? masters.data && total(masters.data) : undefined
      }
    >
      {source === 'masters' ? (
        <Masters {...shared} report={masters.data} error={masters.error} />
      ) : you && you.length > 0 ? (
        <YourGames
          {...shared}
          you={you}
          fen={fen}
          side={side}
          onSideChange={setSide}
        />
      ) : (
        players && (
          <div className="flex flex-col items-start gap-3 p-4">
            <p className="text-dim">
              Import your games from Lichess to see what you play here.
            </p>
            <Link to="/analysis/import" className={buttonVariants()}>
              Import your games
            </Link>
          </div>
        )
      )}
    </ExplorerPanel>
  );
}

const total = ({ white, draws, black }: MastersReport) => white + draws + black;

/** The ply of the next move, from the FEN's own counters. */
function plyAfter(fen: string): number {
  const [, turn, , , , number] = fen.split(' ');
  return 2 * Number(number) - (turn === 'w' ? 1 : 0);
}

type MovesProps = { number: string; onPlay: (san: string) => void };

function Masters({
  report,
  error,
  ...shared
}: MovesProps & { report?: MastersReport; error: Error | null }) {
  if (error) {
    return (
      <p role="status" className="p-4 text-dim">
        {error instanceof OfflineError
          ? 'Master games need a connection. Your games work without one.'
          : error instanceof LoginNeededError
            ? "Lichess now asks for a login to show master games, and Passant doesn't have one. Your games still work."
            : error instanceof RateLimitedError
              ? 'Lichess asked for a pause. Try again in a minute.'
              : "Lichess didn't answer. Step to another move and back to try again."}
      </p>
    );
  }
  if (!report) {
    return (
      <p role="status" className="p-4 text-dim">
        Asking Lichess…
      </p>
    );
  }
  const moves = report.moves.map(({ white, draws, black, ...move }) => ({
    ...move,
    games: white + draws + black,
    won: white,
    drawn: draws,
    lost: black,
  }));
  return (
    <>
      {moves.length > 0 ? (
        <MoveScores {...shared} moves={moves} />
      ) : (
        <p className="p-4 text-dim">
          {total(report) > 0
            ? 'The master games that got here ended here.'
            : 'No master games got here.'}
        </p>
      )}
      {report.unreadable > 0 && (
        <p className="px-4 pb-3 text-meta text-dim">
          {report.unreadable === 1
            ? "1 move couldn't be read and isn't shown."
            : `${report.unreadable} moves couldn't be read and aren't shown.`}
        </p>
      )}
      <TopGames games={report.topGames} />
    </>
  );
}

function YourGames({
  you,
  fen,
  side,
  onSideChange,
  ...shared
}: MovesProps & {
  /** Every account of yours with games. */
  you: PlayerWithCount[];
  fen: string;
  side: Side;
  onSideChange: (side: Side) => void;
}) {
  const { data, isError } = useReport(
    { players: you.map(({ id }) => id), side, key: positionKey(fen) },
    you.reduce((sum, { games }) => sum + games, 0),
  );
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-4 px-4 pt-3">
        <label className="flex items-center gap-2.5 font-medium">
          You had
          <select
            value={side}
            onChange={({ target }) =>
              onSideChange(target.value === 'black' ? 'black' : 'white')
            }
            className="h-9 rounded-md border border-line-strong bg-card px-2.5 font-normal pointer-coarse:h-11"
          >
            <option value="white">White</option>
            <option value="black">Black</option>
          </select>
        </label>
        {data && (
          <span className="ml-auto text-meta text-muted-foreground">
            {data.games.toLocaleString('en')}{' '}
            {data.games === 1 ? 'game' : 'games'}
          </span>
        )}
      </div>
      {isError && (
        <p role="alert" className="p-4 text-error">
          ✗ Your games couldn't be read. Reload the page to try again.
        </p>
      )}
      {data &&
        (data.moves.length > 0 ? (
          <MoveScores {...shared} moves={data.moves} player="You" />
        ) : (
          <p className="p-4 text-dim">
            {data.games > 0
              ? 'Your games that got here ended here.'
              : 'None of your games got here.'}
          </p>
        ))}
    </>
  );
}
