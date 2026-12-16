import { useState } from 'react';
import { BookmarkSimpleIcon } from '@phosphor-icons/react';

import type { BoardShape } from '@/components/chess';
import { Button } from '@/components/ui/button';
import { useShortcut } from '@/hooks';
import { moveLabel, type MoveNode } from '@/lib/chess/move-tree';
import type { SourceRef } from '@/lib/db';

import { NoteSheet } from './note-sheet';

type SavePositionProps = {
  fen: string;
  /** The move that led here. None at the start. */
  move?: Pick<MoveNode, 'id' | 'ply' | 'san'>;
  /** Where this is, without the move. */
  source: Omit<SourceRef, 'nodeId' | 'ply'>;
  /** The book's next move, offered as the one to practise. */
  nextMove?: string;
  drawn?: BoardShape[];
  onSaved?: () => void;
  variant?: 'primary' | 'secondary';
};

/** Save the position on the board as a note. Also on the S key (N1). */
export function SavePosition({
  fen,
  move,
  source,
  nextMove,
  drawn,
  onSaved,
  variant = 'primary',
}: SavePositionProps) {
  const [open, setOpen] = useState(false);
  useShortcut('s', () => setOpen(true));
  return (
    <>
      <Button
        variant={variant}
        aria-keyshortcuts="s"
        title="Save position (S)"
        onClick={() => setOpen(true)}
      >
        <BookmarkSimpleIcon aria-hidden />
        Save position
      </Button>
      <NoteSheet
        open={open}
        onClose={() => setOpen(false)}
        fen={fen}
        title={move ? `After ${moveLabel(move)}` : 'Starting position'}
        source={{
          ...source,
          ...(move && { nodeId: move.id }),
          ...(source.gameId && { ply: move?.ply ?? 0 }),
        }}
        nextMove={nextMove}
        drawn={drawn}
        onSaved={onSaved}
      />
    </>
  );
}
