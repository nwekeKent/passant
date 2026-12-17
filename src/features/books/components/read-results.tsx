import { useEffect, useMemo, useRef } from 'react';

import { Card, CardHeader } from '@/components/ui/card';
import { countMoves } from '@/lib/chess/move-tree';
import { toRows, type Fixes, type ParseResult } from '@/lib/parser';

import { StatusRow } from './status-row';

type ReadResultsProps = {
  result: ParseResult;
  fixes: Fixes;
  currentId?: string | null;
  onSelect: (nodeId: string) => void;
  /** `undefined` takes an earlier fix back. */
  onFix: (start: number, fix: string | null | undefined) => void;
};

/** Step 2 of pasting: everything in the text, and what became of it. */
export function ReadResults({
  result,
  fixes,
  currentId,
  onSelect,
  onFix,
}: ReadResultsProps) {
  const list = useRef<HTMLUListElement>(null);
  const refocus = useRef(false);

  const rows = useMemo(
    () =>
      // Brackets and commas on their own say nothing.
      toRows(result.tokens).filter(
        (row) =>
          row.kind !== 'text' ||
          row.tokens.some((t) => /[\p{L}\p{N}]/u.test(t.text)),
      ),
    [result],
  );
  const moves = useMemo(() => countMoves(result.tree), [result]);
  const problems = rows.filter((row) => row.kind === 'unreadable').length;

  // The form that was just used is gone, so go to the next one.
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    const next = list.current?.querySelector<HTMLElement>('[data-fix-input]');
    (next ?? list.current)?.focus();
  }, [result]);

  const change = (start: number, fix: string | null | undefined) => {
    refocus.current = true;
    onFix(start, fix);
  };

  return (
    <Card as="div" className="overflow-hidden">
      <CardHeader
        title={
          <span role="status">
            {moves} {moves === 1 ? 'move' : 'moves'} read
            {problems > 0 && `, ${problems} to fix`}
          </span>
        }
      />
      <ul
        ref={list}
        tabIndex={-1}
        aria-label="What was read"
        className="relative max-h-[min(620px,65dvh)] divide-y divide-line-soft overflow-y-auto focus:outline-none"
      >
        {rows.map((row) => (
          <StatusRow
            key={row.tokens[0].start}
            row={row}
            currentId={currentId}
            onSelect={onSelect}
            onFix={(token, fix) => change(token.start, fix)}
            onUndo={(token) => change(token.start, undefined)}
            isFixed={(token) => fixes[token.start] !== undefined}
          />
        ))}
      </ul>
    </Card>
  );
}
