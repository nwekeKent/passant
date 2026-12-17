import { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { toast } from 'sonner';

import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Tag } from '@/components/ui/tag';
import { useGameImportStore } from '@/store/game-import-store';

import { usePlayers, useRemovePlayer, type PlayerWithCount } from '../api';

/** Accounts whose games are here, for Settings (X3). */
export function PlayersSection() {
  const players = usePlayers();
  return (
    <Card>
      <CardHeader title="Players" />
      <CardBody className="flex flex-col gap-4">
        <p className="text-dim">
          Lichess accounts whose games you've imported, yours and other
          people's. Their games stay on this device.
        </p>
        {players && players.length > 0 && (
          <ul className="flex flex-col gap-3">
            {players.map((player) => (
              <PlayerRow key={player.id} player={player} />
            ))}
          </ul>
        )}
        <Link
          to="/analysis/import"
          className={buttonVariants({ className: 'self-start' })}
        >
          Import from Lichess
        </Link>
      </CardBody>
    </Card>
  );
}

function PlayerRow({ player }: { player: PlayerWithCount }) {
  const { id, name, isMe, games } = player;
  const [asking, setAsking] = useState(false);
  const question = useRef<HTMLParagraphElement>(null);
  const start = useRef<HTMLButtonElement>(null);
  const remove = useRemovePlayer();
  // Its next batch would bring the player straight back.
  const importing = useGameImportStore(
    ({ current }) => current?.state === 'running' && current.playerId === id,
  );
  const count = `${games.toLocaleString('en')} ${games === 1 ? 'game' : 'games'}`;

  // The button just pressed is gone, so focus moves on to what replaced it.
  useEffect(() => {
    if (asking) question.current?.focus();
  }, [asking]);

  const removeWith = (withGames: boolean) =>
    remove.mutate(
      { id, games: withGames },
      {
        onSuccess: () => toast(`Removed ${name}.`),
        onError: () => toast("That couldn't be removed. Try again."),
      },
    );

  return (
    <li>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium">{name}</span>
        {isMe && <Tag tone="highlight">You</Tag>}
        <span className="text-meta text-muted-foreground">{count}</span>
        {!asking && (
          <Button
            ref={start}
            size="sm"
            variant="ghost"
            className="ml-auto"
            disabled={importing}
            onClick={() => setAsking(true)}
          >
            Remove<span className="sr-only"> {name}</span>
          </Button>
        )}
      </div>
      {asking && (
        <div
          role="group"
          aria-label={`Remove ${name}`}
          className="mt-2 rounded-md border border-error/30 bg-error/10 p-3"
        >
          <p ref={question} tabIndex={-1} className="outline-none">
            Delete {name}'s games too? Moves you added to them go as well, and
            this can't be undone. Games against other players here stay, and so
            do your notes.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="danger"
              disabled={remove.isPending}
              onClick={() => removeWith(true)}
            >
              Delete the games
            </Button>
            <Button
              size="sm"
              disabled={remove.isPending}
              onClick={() => removeWith(false)}
            >
              Keep the games
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setAsking(false);
                requestAnimationFrame(() => start.current?.focus());
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}
