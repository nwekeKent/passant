import { useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';

import { BoardWorkspace, EngineToggle, MoveScores } from '@/components/chess';
import { PageHeader } from '@/components/layouts/page-header';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { PositionNotes, SavePosition, useBoardNotes } from '@/features/notes';
import { useLine, type LineSearch } from '@/hooks';
import { gameListMeta, gameTitle, speedLabel } from '@/lib/chess/game-info';
import { getNode, moveNumber } from '@/lib/chess/move-tree';
import { positionKey } from '@/lib/chess/position-key';
import { playerId, type Speed } from '@/lib/db';
import type { Side } from '@/lib/chess/position';
import type { PositionReport } from '@/lib/games/repertoire';

import { usePlayers, useReport, type PlayerWithCount } from '../api';

export type PrepareSearch = LineSearch & {
  /** The side you'll have. White without it. */
  as?: 'black';
  speed?: Speed;
  /** Only games from the last so many months. */
  months?: number;
};

export function PreparePage({
  name,
  search,
}: {
  name: string;
  search: PrepareSearch;
}) {
  const players = usePlayers();
  if (!players) return null;
  const player = players.find(({ id }) => id === playerId(name));
  if (!player) {
    return (
      <>
        <PageHeader title="Player not found" />
        <div className="p-6 desk:p-7">
          <p className="mb-4 text-dim">
            There are no games of “{name}” on this device yet.
          </p>
          <Link
            to="/analysis/import"
            className={buttonVariants({ variant: 'primary' })}
          >
            Import their games
          </Link>
        </div>
      </>
    );
  }
  return <Prepare player={player} search={search} />;
}

function Prepare({
  player,
  search,
}: {
  player: PlayerWithCount;
  search: PrepareSearch;
}) {
  const navigate = useNavigate();
  const { name } = player;
  const mine: Side = search.as ?? 'white';
  const theirs: Side = mine === 'white' ? 'black' : 'white';
  const [engineOn, setEngineOn] = useState(false);
  // One moment for the whole visit, or every render would ask again.
  const [now] = useState(Date.now);

  const go = (changes: Partial<PrepareSearch>, replace = false) =>
    void navigate({
      to: '/analysis/prepare/$player',
      params: { player: name },
      search: { ...search, ...changes },
      replace,
    });

  const line = useLine(search, (next, { replace }) =>
    go({ line: next.line || undefined, ply: next.ply }, replace),
  );
  const current = getNode(line.tree, line.currentId);
  const fen = current?.fenAfter ?? line.tree.startFen;
  const { notes, board, drawn, clearDrawn } = useBoardNotes(fen);
  const report = useReport(
    {
      players: [player.id],
      side: theirs,
      key: positionKey(fen),
      speed: search.speed,
      since: search.months && now - search.months * 30.4 * 86_400_000,
    },
    player.games,
  );

  return (
    <>
      <PageHeader
        title={`Prepare for ${name}`}
        breadcrumb={
          <Link
            to="/analysis"
            search={{ player: player.id }}
            className="hover:underline"
          >
            {name}'s games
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
      <Options player={player} search={search} onChange={(next) => go(next)} />
      <BoardWorkspace
        // Turns the board round with your side.
        key={mine}
        {...line}
        {...board}
        engineOn={engineOn}
        startFrom={mine}
        before={
          report.isError ? (
            <p role="alert" className="text-error">
              ✗ {name}'s games couldn't be read. Reload the page to try again.
            </p>
          ) : (
            report.data && (
              <Moves
                report={report.data}
                name={name}
                theirTurn={fen.split(' ')[1] === theirs[0]}
                number={moveNumber({ ply: (current?.ply ?? 0) + 1 })}
                onPlay={(san) => line.playMove({ san })}
              />
            )
          )
        }
      >
        {report.data && report.data.recent.length > 0 && (
          <RecentGames report={report.data} />
        )}
        <PositionNotes notes={notes} drawn={drawn} onSaved={clearDrawn} />
      </BoardWorkspace>
    </>
  );
}

const PERIODS = [3, 6, 12];

const select =
  'h-11 rounded-md border border-line-strong bg-card px-2.5 font-normal';

function Options({
  player,
  search,
  onChange,
}: {
  player: PlayerWithCount;
  search: PrepareSearch;
  onChange: (changes: Partial<PrepareSearch>) => void;
}) {
  return (
    <div className="flex flex-wrap gap-x-6 gap-y-3 px-4 pt-4 desk:px-7 sm:px-6">
      <label className="flex items-center gap-2.5 font-medium">
        You have
        <select
          value={search.as ?? 'white'}
          onChange={({ target }) =>
            onChange({
              as: target.value === 'black' ? 'black' : undefined,
            })
          }
          className={select}
        >
          <option value="white">White</option>
          <option value="black">Black</option>
        </select>
      </label>
      <label className="flex items-center gap-2.5 font-medium">
        Speed
        <select
          value={search.speed ?? ''}
          onChange={({ target }) =>
            onChange({ speed: (target.value || undefined) as Speed })
          }
          className={select}
        >
          <option value="">All</option>
          {player.speeds.map((speed) => (
            <option key={speed} value={speed}>
              {speedLabel(speed)}
            </option>
          ))}
        </select>
      </label>
      <label className="flex items-center gap-2.5 font-medium">
        Played
        <select
          value={search.months ?? ''}
          onChange={({ target }) =>
            onChange({ months: Number(target.value) || undefined })
          }
          className={select}
        >
          <option value="">Any time</option>
          {PERIODS.map((months) => (
            <option key={months} value={months}>
              Last {months} months
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

function Moves({
  report,
  name,
  theirTurn,
  number,
  onPlay,
}: {
  report: PositionReport;
  name: string;
  theirTurn: boolean;
  number: string;
  onPlay: (san: string) => void;
}) {
  const { games, moves } = report;
  return (
    <Card>
      <CardHeader
        title={theirTurn ? `What ${name} plays` : `What ${name} has faced`}
        meta={`${games.toLocaleString('en')} ${games === 1 ? 'game' : 'games'}`}
      />
      {moves.length > 0 ? (
        <MoveScores
          moves={moves}
          number={number}
          player={name}
          onPlay={onPlay}
        />
      ) : (
        <p className="px-4 py-3 text-dim">
          {games > 0
            ? 'Their games that got here ended here.'
            : 'None of their games got here. Step back, or change the choices above the board.'}
        </p>
      )}
    </Card>
  );
}

function RecentGames({
  report: { recent, games },
}: {
  report: PositionReport;
}) {
  return (
    <Card>
      <CardHeader
        title="Games with this position"
        meta={games > recent.length && `Latest ${recent.length}`}
      />
      <ul className="divide-y divide-line-soft">
        {recent.map(({ id, ply, headers, speed }) => (
          <li key={id}>
            <Link
              to="/analysis/$gameId"
              params={{ gameId: String(id) }}
              search={ply ? { ply } : {}}
              className="block px-4 py-2.5 -outline-offset-2 hover:bg-raised"
            >
              <span className="block font-medium">{gameTitle(headers)}</span>
              <span className="block text-meta text-muted-foreground">
                {gameListMeta({ headers, speed })}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
