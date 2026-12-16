import { useEffect, useId, useRef, useState } from 'react';
import { Chessground } from '@lichess-org/chessground';
import type { Api } from '@lichess-org/chessground/api';

import './board-theme.css';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { START_FEN } from '@/lib/chess/position';
import {
  checkSetup,
  possibleCastling,
  setupFromFen,
  withPiece,
  type CastlingRight,
  type Setup,
} from '@/lib/chess/setup';
import { cn } from '@/lib/utils';

import { PieceImage, type PieceLetter } from './piece-image';

const PIECES: [PieceLetter, string][] = [
  ['k', 'king'],
  ['q', 'queen'],
  ['r', 'rook'],
  ['b', 'bishop'],
  ['n', 'knight'],
  ['p', 'pawn'],
];

const CASTLING: [CastlingRight, string][] = [
  ['K', 'White O-O'],
  ['Q', 'White O-O-O'],
  ['k', 'Black O-O'],
  ['q', 'Black O-O-O'],
];

const EMPTY = '8/8/8/8/8/8/8/8';

/** "move" drags pieces about, "erase" clears squares, a FEN letter places. */
type Tool = 'move' | 'erase' | (string & {});

type BoardEditorProps = {
  value: Setup;
  onChange: (setup: Setup) => void;
};

/**
 * Set up a position by hand. What's wrong with it, if anything, is shown
 * below; callers take the position from `checkSetup`, which refuses it too.
 */
export function BoardEditor({ value, onChange }: BoardEditorProps) {
  const id = useId();
  const element = useRef<HTMLDivElement>(null);
  const api = useRef<Api>(null);
  const [tool, setTool] = useState<Tool>('move');
  const [square, setSquare] = useState('');
  const { placement, turn, castling } = value;

  const possible = possibleCastling(placement);
  const check = checkSetup(value);
  const piece = tool === 'move' || tool === 'erase' ? null : tool;

  const place = (key: string) =>
    onChange({ ...value, placement: withPiece(placement, key, piece) });

  // Chessground keeps the first handlers it's given, so they go through a ref.
  const handlers = useRef<{
    select: (key: string) => void;
    change: () => void;
  }>(null);
  useEffect(() => {
    handlers.current = {
      select: (key) => {
        if (tool !== 'move') place(key);
      },
      change: () => {
        const next = api.current?.getFen();
        if (next && next !== placement) onChange({ ...value, placement: next });
      },
    };
  });

  useEffect(() => {
    if (!element.current) return;
    const ground = Chessground(element.current, {
      fen: EMPTY,
      autoCastle: false,
      highlight: { lastMove: false, check: false },
      animation: { enabled: false },
      movable: { free: true, color: 'both', showDests: false },
      premovable: { enabled: false },
      draggable: { deleteOnDropOff: true },
      drawable: { enabled: false },
      events: {
        select: (key) => handlers.current?.select(key),
        change: () => handlers.current?.change(),
      },
    });
    api.current = ground;
    return () => {
      ground.destroy();
      api.current = null;
    };
  }, []);

  useEffect(() => {
    const moving = tool === 'move';
    api.current?.set({
      fen: placement,
      movable: { color: moving ? 'both' : undefined },
      draggable: { enabled: moving },
      selectable: { enabled: moving },
    });
  }, [placement, tool]);

  const validSquare = /^[a-h][1-8]$/.test(square);

  return (
    <div className="flex flex-col gap-3">
      <div className="relative mb-4 ml-4 aspect-square w-[calc(100%-1rem)]">
        <div
          role="img"
          aria-label={`Position being set up: ${placement}`}
          className="passant-board absolute inset-0 rounded-board shadow-board"
        >
          <div ref={element} />
        </div>
      </div>

      <div role="group" aria-label="Pieces" className="flex flex-col gap-1">
        {(['white', 'black'] as const).map((color) => (
          <div key={color} className="flex gap-1">
            {PIECES.map(([letter, role]) => {
              const value = color === 'white' ? letter.toUpperCase() : letter;
              return (
                <button
                  key={letter}
                  type="button"
                  aria-label={`${color} ${role}`}
                  aria-pressed={tool === value}
                  onClick={() => setTool(tool === value ? 'move' : value)}
                  className={cn(
                    'passant-board size-11 rounded-md border border-transparent hover:bg-raised',
                    tool === value && 'border-primary bg-selection',
                  )}
                >
                  <PieceImage piece={letter} color={color} />
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          aria-pressed={tool === 'move'}
          className={cn(tool === 'move' && 'border-primary bg-selection')}
          onClick={() => setTool('move')}
        >
          Move pieces
        </Button>
        <Button
          size="sm"
          aria-pressed={tool === 'erase'}
          className={cn(tool === 'erase' && 'border-primary bg-selection')}
          onClick={() => setTool('erase')}
        >
          Erase
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => onChange({ ...value, placement: EMPTY })}
        >
          Clear board
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => onChange(setupFromFen(START_FEN))}
        >
          Reset
        </Button>
      </div>

      {tool !== 'move' && (
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (!validSquare) return;
            place(square);
            setSquare('');
          }}
        >
          <label htmlFor={`${id}-square`} className="text-meta text-dim">
            Click a square, or type one
          </label>
          <Input
            id={`${id}-square`}
            value={square}
            onChange={(e) => setSquare(e.target.value.trim().toLowerCase())}
            placeholder="e4"
            maxLength={2}
            autoComplete="off"
            className="h-8 w-16 font-mono text-notation"
          />
          <Button type="submit" size="sm" disabled={!validSquare}>
            {tool === 'erase' ? 'Erase square' : 'Place piece'}
          </Button>
        </form>
      )}

      <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <legend className="mb-1 font-semibold">Side to move</legend>
        {(['w', 'b'] as const).map((side) => (
          <label
            key={side}
            className="flex min-h-8 items-center gap-2 pointer-coarse:min-h-11"
          >
            <input
              type="radio"
              name={`${id}-turn`}
              checked={turn === side}
              onChange={() => onChange({ ...value, turn: side })}
              className="accent-primary"
            />
            {side === 'w' ? 'White' : 'Black'}
          </label>
        ))}
      </fieldset>
      <fieldset className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <legend className="mb-1 font-semibold">Castling still allowed</legend>
        {CASTLING.map(([right, label]) => {
          const allowed = possible.includes(right);
          return (
            <label
              key={right}
              className={cn(
                'flex min-h-8 items-center gap-2 pointer-coarse:min-h-11',
                !allowed && 'text-muted-foreground',
              )}
            >
              <input
                type="checkbox"
                disabled={!allowed}
                checked={allowed && castling.includes(right)}
                onChange={(event) =>
                  onChange({
                    ...value,
                    castling: event.target.checked
                      ? [...castling, right]
                      : castling.filter((c) => c !== right),
                  })
                }
                className="accent-primary"
              />
              {label}
            </label>
          );
        })}
      </fieldset>
      <p role="status" className={'error' in check ? 'text-error' : 'text-ok'}>
        {'error' in check ? `✗ ${check.error}` : '✓ This position is fine.'}
      </p>
    </div>
  );
}
