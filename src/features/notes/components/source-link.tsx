import type { ReactNode } from 'react';
import { Link } from '@tanstack/react-router';

import type { NoteSource } from '@/lib/db';

/** Open the book or game a note came from, at its position. */
export function SourceLink({
  source,
  className,
  children,
}: {
  source: NoteSource;
  className?: string;
  children: ReactNode;
}) {
  const { nodeId } = source;
  const at = nodeId ? { node: nodeId } : {};
  if (source.kind === 'game') {
    return (
      <Link
        to="/analysis/$gameId"
        params={{ gameId: String(source.gameId) }}
        search={at}
        className={className}
      >
        {children}
      </Link>
    );
  }
  const bookId = String(source.bookId);
  const { exampleId } = source;
  if (source.format !== 'paste') {
    return (
      <Link
        to="/books/$bookId/read"
        params={{ bookId }}
        search={{
          page: source.page ?? 1,
          ...(exampleId && { example: exampleId, ...at }),
        }}
        className={className}
      >
        {children}
      </Link>
    );
  }
  if (!exampleId) {
    return (
      <Link to="/books/$bookId" params={{ bookId }} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <Link
      to="/books/$bookId/read/$exampleId"
      params={{ bookId, exampleId: String(exampleId) }}
      search={at}
      className={className}
    >
      {children}
    </Link>
  );
}
