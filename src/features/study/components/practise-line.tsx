import { useId, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { GraduationCapIcon } from '@phosphor-icons/react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet } from '@/components/ui/sheet';
import { useOpeningName } from '@/hooks';
import { movesToTree } from '@/lib/chess/line';
import {
  mainLine,
  pathTo,
  type MoveTree,
  type NodeId,
} from '@/lib/chess/move-tree';
import { positionKey } from '@/lib/chess/position-key';
import { START_FEN, type Side } from '@/lib/chess/position';
import { formatMoves, hasMoveFor } from '@/lib/openings/catalog';

import { useAddLines } from '../api';
import { LineMoves } from './line-moves';

type PractiseLineProps = {
  tree: MoveTree;
  currentId: NodeId;
  /** The side you're likely to play. */
  side?: Side;
};

/**
 * Learn the moves up to the one on the board (S5). Nowhere to be seen when
 * they don't start from the normal position.
 */
export function PractiseLine({ tree, currentId, side }: PractiseLineProps) {
  const [open, setOpen] = useState(false);
  if (positionKey(tree.startFen) !== positionKey(START_FEN)) return null;
  const moves = pathTo(tree, currentId).map(({ san }) => san);
  return (
    <>
      <Button
        className="self-start"
        disabled={moves.length === 0}
        title={
          moves.length === 0
            ? 'Step to the last move you want to learn first'
            : undefined
        }
        onClick={() => setOpen(true)}
      >
        <GraduationCapIcon aria-hidden />
        Practise this line
      </Button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Practise this line"
      >
        <LineForm moves={moves} side={side} />
      </Sheet>
    </>
  );
}

function LineForm({ moves, side: first }: { moves: string[]; side?: Side }) {
  const id = useId();
  const navigate = useNavigate();
  const add = useAddLines();
  const known = useOpeningName(START_FEN, mainLine(movesToTree(moves)));
  const [typed, setTyped] = useState<string>();
  const [side, setSide] = useState<Side>(first ?? 'white');
  const name = typed ?? known ?? '';
  const playable = hasMoveFor(side, moves);

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        add.mutate([{ name: name.trim() || formatMoves(moves), side, moves }], {
          onSuccess: ([lineId]) => {
            toast('Line added. Its cards start tomorrow.');
            void navigate({
              to: '/study/lines/$lineId',
              params: { lineId: String(lineId) },
            });
          },
        });
      }}
    >
      <div>
        <p className="font-mono break-words">
          <LineMoves moves={moves} />
        </p>
        <p className="mt-1 text-meta text-muted-foreground">
          The moves up to the one on the board.
        </p>
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-name`} className="font-semibold">
          Name
        </label>
        <Input
          id={`${id}-name`}
          value={name}
          autoComplete="off"
          onChange={(event) => setTyped(event.target.value)}
        />
      </div>
      <fieldset>
        <legend className="font-semibold">You play</legend>
        <div className="flex gap-x-6">
          {(['white', 'black'] as const).map((value) => (
            <label key={value} className="flex min-h-11 items-center gap-2.5">
              <input
                type="radio"
                name={`${id}-side`}
                checked={side === value}
                onChange={() => setSide(value)}
                className="size-4 accent-primary"
              />
              {value === 'white' ? 'White' : 'Black'}
            </label>
          ))}
        </div>
      </fieldset>
      {!playable && (
        <p role="status" className="text-dim">
          Black has no move in this line yet.
        </p>
      )}
      {add.isError && (
        <p role="alert" className="text-error">
          ✗ The line couldn't be saved on this device. Try again.
        </p>
      )}
      <Button
        type="submit"
        variant="primary"
        className="self-start"
        disabled={!playable || add.isPending}
      >
        Learn this line
      </Button>
    </form>
  );
}
