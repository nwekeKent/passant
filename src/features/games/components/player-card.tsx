import { Link } from '@tanstack/react-router';

import { Button, buttonVariants } from '@/components/ui/button';
import { Tag } from '@/components/ui/tag';
import { useOnline } from '@/hooks';
import { speedLabel } from '@/lib/chess/game-info';
import { startGameImport } from '@/store/game-import-store';

import type { PlayerWithCount } from '../api';

const OLDER = 200;

export function PlayerCard({
  player,
  busy,
}: {
  player: PlayerWithCount;
  busy: boolean;
}) {
  const online = useOnline();
  const { id, name, isMe, speeds, games, complete } = player;
  const start = (kind: 'new' | 'older') =>
    void startGameImport({ name, isMe, speeds, kind, max: OLDER });
  return (
    <li className="flex flex-col gap-3 px-4 py-4">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-semibold">{name}</h3>
          {isMe && <Tag tone="highlight">You</Tag>}
        </div>
        <p className="text-meta text-muted-foreground">
          {games.toLocaleString('en')} {games === 1 ? 'game' : 'games'} ·{' '}
          {speeds.map(speedLabel).join(', ')}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {games > 0 && !isMe && (
          <Link
            to="/analysis/prepare/$player"
            params={{ player: name }}
            className={buttonVariants({ size: 'sm' })}
          >
            Prepare<span className="sr-only"> for {name}</span>
          </Link>
        )}
        {games > 0 && (
          <Link
            to="/analysis"
            search={{ player: id }}
            className={buttonVariants({ size: 'sm' })}
          >
            See games<span className="sr-only"> of {name}</span>
          </Link>
        )}
        <Button
          size="sm"
          disabled={busy || !online}
          onClick={() => start('new')}
        >
          Get new games<span className="sr-only"> of {name}</span>
        </Button>
        {!complete && (
          <Button
            size="sm"
            disabled={busy || !online}
            onClick={() => start('older')}
          >
            Get {OLDER} older<span className="sr-only"> games of {name}</span>
          </Button>
        )}
      </div>
    </li>
  );
}
