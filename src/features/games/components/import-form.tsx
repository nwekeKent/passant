import { useId, useState, type FormEvent } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useOnline } from '@/hooks';
import { speedLabel } from '@/lib/chess/game-info';
import { SPEEDS, type Speed } from '@/lib/db';
import { parseUsername } from '@/lib/services/lichess/games';
import { startGameImport } from '@/store/game-import-store';

const AMOUNTS = [
  { value: 200, label: 'Latest 200' },
  { value: 1000, label: 'Latest 1,000' },
  { value: 0, label: 'All games' },
];

const WHO = [
  { isMe: true, label: 'This is me' },
  { isMe: false, label: "Someone I'm preparing for" },
];

export function ImportForm({ busy }: { busy: boolean }) {
  const id = useId();
  const online = useOnline();
  const [text, setText] = useState('');
  const [isMe, setIsMe] = useState(true);
  const [amount, setAmount] = useState(200);
  const [speeds, setSpeeds] = useState<Speed[]>([
    'bullet',
    'blitz',
    'rapid',
    'classical',
  ]);
  const [error, setError] = useState<string>();

  function submit(event: FormEvent) {
    event.preventDefault();
    const name = parseUsername(text);
    if (!name) {
      setError('Type a Lichess username, or paste the link to a profile.');
      return;
    }
    if (speeds.length === 0) {
      setError('Choose at least one speed.');
      return;
    }
    setError(undefined);
    void startGameImport({
      name,
      isMe,
      speeds,
      kind: 'latest',
      max: amount || undefined,
    });
  }

  return (
    <Card>
      <CardHeader title="Add a player" />
      <CardBody>
        <form onSubmit={submit} noValidate className="flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-name`} className="font-semibold">
              Lichess username
            </label>
            <Input
              id={`${id}-name`}
              value={text}
              onChange={(event) => setText(event.target.value)}
              autoCapitalize="none"
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              aria-invalid={!!error && !parseUsername(text)}
              aria-describedby={`${id}-hint${error ? ` ${id}-error` : ''}`}
              className="h-11 max-w-sm"
            />
            <p id={`${id}-hint`} className="text-meta text-muted-foreground">
              Games on Lichess are public, so there's nothing to log in to. Only
              the username and the choices below are sent.
            </p>
          </div>

          <fieldset>
            <legend className="font-semibold">Who is it?</legend>
            <div className="flex flex-wrap gap-x-6">
              {WHO.map((who) => (
                <label
                  key={who.label}
                  className="flex min-h-11 items-center gap-2.5"
                >
                  <input
                    type="radio"
                    name={`${id}-who`}
                    checked={isMe === who.isMe}
                    onChange={() => setIsMe(who.isMe)}
                    className="size-4 accent-primary"
                  />
                  {who.label}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="font-semibold">Speeds</legend>
            <div className="flex flex-wrap gap-x-6">
              {SPEEDS.map((speed) => (
                <label
                  key={speed}
                  className="flex min-h-11 items-center gap-2.5"
                >
                  <input
                    type="checkbox"
                    checked={speeds.includes(speed)}
                    onChange={(event) =>
                      setSpeeds(
                        SPEEDS.filter((other) =>
                          other === speed
                            ? event.target.checked
                            : speeds.includes(other),
                        ),
                      )
                    }
                    className="size-4 accent-primary"
                  />
                  {speedLabel(speed)}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${id}-amount`} className="font-semibold">
              How many
            </label>
            <select
              id={`${id}-amount`}
              value={amount}
              onChange={(event) => setAmount(Number(event.target.value))}
              className="h-11 w-fit min-w-40 rounded-md border border-line-strong bg-card px-2.5"
            >
              {AMOUNTS.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <p className="text-meta text-muted-foreground">
              Lichess sends about 25 games a second. You can stop at any time
              and get older games later.
            </p>
          </div>

          {error && (
            <p id={`${id}-error`} role="alert" className="text-error">
              ✗ {error}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" variant="primary" disabled={busy || !online}>
              Import games
            </Button>
            {!online && (
              <p className="text-dim">Importing needs a connection.</p>
            )}
          </div>
        </form>
      </CardBody>
    </Card>
  );
}
