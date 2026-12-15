import { useId, useState } from 'react';

import { MoveToken } from '@/components/chess';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { ParsedToken, ReadRow, RowKind } from '@/lib/parser';
import { cn } from '@/lib/utils';

const STATE: Record<RowKind, { glyph: string; label: string; tone: string }> = {
  read: { glyph: '✓', label: 'Read:', tone: 'text-ok' },
  text: { glyph: '“', label: 'Text:', tone: 'text-muted-foreground' },
  skipped: { glyph: '–', label: 'Skipped:', tone: 'text-muted-foreground' },
  unreadable: { glyph: '✗', label: "Can't read:", tone: 'text-error' },
  waiting: { glyph: '…', label: 'Waiting:', tone: 'text-muted-foreground' },
};

const MAX_INDENT = 4;

type StatusRowProps = {
  row: ReadRow;
  /** The move on the preview board. */
  currentId?: string | null;
  onSelect: (nodeId: string) => void;
  /** Replace a token with typed moves, or null for "not a move". */
  onFix: (token: ParsedToken, fix: string | null) => void;
  /** Take back an earlier fix. Only tokens that have one get the button. */
  onUndo: (token: ParsedToken) => void;
  isFixed: (token: ParsedToken) => boolean;
};

/** One line of "what was read" (DESIGN_SYSTEM.md, StatusRow). */
export function StatusRow({
  row,
  currentId,
  onSelect,
  onFix,
  onUndo,
  isFixed,
}: StatusRowProps) {
  const { glyph, label, tone } = STATE[row.kind];
  const problem = row.tokens.find((t) => t.status === 'unreadable');
  const fixed = row.tokens.find(isFixed);
  const notes = [...new Set(row.tokens.flatMap((t) => t.note ?? []))];
  // Spaced as in the text, so a full stop stays with its word.
  const plain = row.tokens
    .map((t, i) => (i && row.tokens[i - 1].end < t.start ? ' ' : '') + t.text)
    .join('');

  return (
    <li
      className="px-4 py-2 [contain-intrinsic-size:auto_38px] [content-visibility:auto]"
      style={{
        paddingInlineStart: `${16 + 18 * Math.min(row.depth, MAX_INDENT)}px`,
      }}
    >
      <div className="flex items-baseline gap-2.5">
        <span className={cn('w-3 shrink-0 text-center', tone)} aria-hidden>
          {glyph}
        </span>
        <span className="sr-only">{label}</span>
        <div className="min-w-0 break-words">
          {row.kind === 'read' ? (
            <span className="flex flex-wrap items-baseline gap-x-1">
              {row.tokens.map((token) =>
                token.status === 'move' ? (
                  <MoveToken
                    key={token.start}
                    san={token.san!}
                    state={
                      token.nodeId === currentId
                        ? 'current'
                        : row.depth > 0
                          ? 'variation'
                          : 'played'
                    }
                    onClick={() => onSelect(token.nodeId!)}
                  />
                ) : (
                  <span
                    key={token.start}
                    className="font-mono text-notation text-muted-foreground"
                  >
                    {token.text}
                  </span>
                ),
              )}
            </span>
          ) : row.kind === 'text' ? (
            <span className="line-clamp-2 font-serif text-dim">{plain}</span>
          ) : (
            <span
              className={cn(
                'font-mono text-notation',
                row.kind === 'unreadable'
                  ? 'font-semibold text-error'
                  : 'text-muted-foreground',
              )}
            >
              {plain}
            </span>
          )}
        </div>
        {(notes.length > 0 || fixed) && (
          <span className="ml-auto flex shrink-0 items-baseline gap-2 text-right text-meta text-muted-foreground max-sm:shrink">
            {notes.join(', ')}
            {fixed && !problem && (
              <Button
                variant="link"
                className="text-meta"
                aria-label={`Undo your change to ${fixed.text}`}
                onClick={() => onUndo(fixed)}
              >
                Undo
              </Button>
            )}
          </span>
        )}
      </div>
      {problem && (
        <FixForm
          key={problem.start}
          token={problem}
          onFix={(fix) => onFix(problem, fix)}
        />
      )}
    </li>
  );
}

function FixForm({
  token,
  onFix,
}: {
  token: ParsedToken;
  onFix: (fix: string | null) => void;
}) {
  const id = useId();
  const [value, setValue] = useState('');
  const suggestions = token.suggestions ?? [];
  return (
    <form
      className="mt-2 mb-1 ml-[22px] flex flex-wrap items-center gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (value.trim()) onFix(value.trim());
      }}
    >
      <label htmlFor={id} className="text-meta text-dim">
        {token.missing ? 'Type what comes before' : 'Type the move'}
      </label>
      <Input
        id={id}
        data-fix-input
        value={value}
        onChange={(event) => setValue(event.target.value)}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        className="h-8 w-28 font-mono text-notation"
      />
      <Button type="submit" size="sm" disabled={!value.trim()}>
        Use this
      </Button>
      <Button size="sm" variant="ghost" onClick={() => onFix(null)}>
        Not a move
      </Button>
      {suggestions.length > 0 && (
        <div className="flex basis-full flex-wrap items-center gap-2">
          <span className="text-meta text-dim">
            {token.missing ? 'In this text:' : 'Legal here:'}
          </span>
          {suggestions.map((san) => (
            <Button
              key={san}
              size="sm"
              className="font-mono text-notation"
              onClick={() => onFix(san)}
            >
              {san}
            </Button>
          ))}
        </div>
      )}
    </form>
  );
}
