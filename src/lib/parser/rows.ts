import type { ParsedToken } from './types';

export type RowKind = 'read' | 'text' | 'skipped' | 'unreadable' | 'waiting';

/** One line of "what was read": a move pair, or a run of something else. */
export type ReadRow = {
  kind: RowKind;
  depth: number;
  tokens: ParsedToken[];
};

const KIND: Record<ParsedToken['status'], RowKind> = {
  move: 'read',
  number: 'read',
  nag: 'read',
  prose: 'text',
  hint: 'text',
  skipped: 'skipped',
  unreadable: 'unreadable',
  waiting: 'waiting',
};

/**
 * Group tokens for display, in text order, leaving none out. White's move
 * and Black's share a row; a problem always has its own.
 */
export function toRows(tokens: ParsedToken[]): ReadRow[] {
  const rows: ReadRow[] = [];
  let pendingNumber: ParsedToken | undefined;
  for (const token of tokens) {
    if (token.status === 'number') {
      if (pendingNumber) rows.push(rowOf(pendingNumber));
      pendingNumber = token;
      continue;
    }
    const kind = KIND[token.status];
    const last = rows.at(-1);
    const moves =
      last?.tokens.filter((t) => t.status === 'move' && t.san).length ?? 0;
    const whiteNumber = pendingNumber && !/\.{2}|…/.test(pendingNumber.text);
    const sameRow =
      last?.kind === kind &&
      last.depth === token.depth &&
      kind !== 'unreadable' &&
      !(kind === 'read' && token.status === 'move' && moves >= 2) &&
      !(kind === 'read' && whiteNumber) &&
      !(kind === 'skipped' && last.tokens[0].note !== token.note);
    // A number belongs with the move it announces, whatever became of it.
    const added = pendingNumber ? [pendingNumber, token] : [token];
    pendingNumber = undefined;
    if (sameRow) last.tokens.push(...added);
    else rows.push({ kind, depth: token.depth, tokens: added });
  }
  if (pendingNumber) rows.push(rowOf(pendingNumber));
  return rows;
}

function rowOf(token: ParsedToken): ReadRow {
  return { kind: KIND[token.status], depth: token.depth, tokens: [token] };
}
