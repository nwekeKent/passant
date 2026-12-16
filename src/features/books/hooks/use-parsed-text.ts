import { useEffect, useMemo, useState } from 'react';

import {
  parseInWorker,
  type Fixes,
  type ParseOptions,
  type ParseResult,
  type StartSource,
} from '@/lib/parser';

type Request = { text: string; options: ParseOptions };

export type ParsedText = {
  /** The latest reading. Kept on screen while a newer one is made. */
  result?: ParseResult;
  /** `result` doesn't match the input yet. */
  busy: boolean;
  failed: boolean;
};

/** Read pasted text in the worker, again on every change. */
export function useParsedText(
  text: string,
  start: { fen: string; source: StartSource } | undefined,
  fixes: Fixes,
): ParsedText {
  const startFen = start?.fen;
  const source = start?.source;
  const request = useMemo<Request | undefined>(
    () =>
      startFen && text.trim()
        ? { text, options: { startFen, source, fixes } }
        : undefined,
    [text, startFen, source, fixes],
  );
  const [done, setDone] = useState<{
    request: Request;
    result?: ParseResult;
  }>();

  useEffect(() => {
    if (!request) return;
    let outdated = false;
    parseInWorker(request.text, request.options).then(
      (result) => {
        if (!outdated) setDone({ request, result });
      },
      () => {
        if (!outdated) setDone({ request });
      },
    );
    return () => {
      outdated = true;
    };
  }, [request]);

  if (!request) return { busy: false, failed: false };
  const busy = done?.request !== request;
  return { result: done?.result, busy, failed: !busy && !done?.result };
}
