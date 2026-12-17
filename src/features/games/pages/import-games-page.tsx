import { Link } from '@tanstack/react-router';

import { PageHeader } from '@/components/layouts/page-header';
import { Card, CardHeader } from '@/components/ui/card';
import { useGameImportStore } from '@/store/game-import-store';

import { usePlayers } from '../api';
import { ImportForm } from '../components/import-form';
import { ImportStatus } from '../components/import-status';
import { PlayerCard } from '../components/player-card';

export function ImportGamesPage() {
  const players = usePlayers();
  const current = useGameImportStore((state) => state.current);
  const busy = current?.state === 'running';
  return (
    <>
      <PageHeader
        title="Import from Lichess"
        breadcrumb={
          <Link to="/analysis" className="hover:underline">
            Analysis
          </Link>
        }
      />
      <div className="grid items-start gap-[22px] p-6 desk:p-7 lg:grid-cols-2">
        <ImportForm busy={busy} />
        <div className="flex min-w-0 flex-col gap-[18px]">
          {current && <ImportStatus current={current} />}
          {players && players.length > 0 && (
            <Card>
              <CardHeader title="Players" />
              <ul className="divide-y divide-line-soft">
                {players.map((player) => (
                  <PlayerCard key={player.id} player={player} busy={busy} />
                ))}
              </ul>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
