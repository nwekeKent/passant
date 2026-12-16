import { wrap, type Remote } from 'comlink';

import type { ParserApi } from './parser.worker';
import type { ParseOptions, ParseResult } from './types';

let parser: Remote<ParserApi> | undefined;

/** `parseText` off the main thread. The worker starts on first use. */
export function parseInWorker(
  text: string,
  options?: ParseOptions,
): Promise<ParseResult> {
  parser ??= wrap<ParserApi>(
    new Worker(new URL('./parser.worker.ts', import.meta.url), {
      type: 'module',
      name: 'parser',
    }),
  );
  return parser.parseText(text, options);
}
