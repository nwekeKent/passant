import { useEffect, useRef } from 'react';

import { PieceImage } from './piece-image';

export type PromotionPiece = 'q' | 'r' | 'b' | 'n';

const PIECES: { id: PromotionPiece; role: string }[] = [
  { id: 'q', role: 'queen' },
  { id: 'r', role: 'rook' },
  { id: 'b', role: 'bishop' },
  { id: 'n', role: 'knight' },
];

type PromotionPickerProps = {
  color: 'white' | 'black';
  onPick: (piece: PromotionPiece) => void;
  onCancel: () => void;
};

/** Asks what a pawn becomes. Covers the board until answered. */
export function PromotionPicker({
  color,
  onPick,
  onCancel,
}: PromotionPickerProps) {
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => first.current?.focus(), []);

  return (
    <div
      className="absolute inset-0 z-20 grid place-items-center rounded-board bg-background/70"
      onClick={onCancel}
    >
      <div
        role="dialog"
        aria-label="Promote pawn to"
        className="flex gap-1 rounded-lg border border-line bg-card p-2 shadow-pop"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={(event) => {
          event.stopPropagation();
          if (event.key === 'Escape') onCancel();
        }}
      >
        {PIECES.map(({ id, role }, i) => (
          <button
            key={id}
            ref={i === 0 ? first : undefined}
            type="button"
            aria-label={role}
            onClick={() => onPick(id)}
            className="passant-board size-14 rounded-md bg-board-light hover:bg-board-dark"
          >
            <PieceImage piece={id} color={color} />
          </button>
        ))}
      </div>
    </div>
  );
}
