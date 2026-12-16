import { wrap, type Remote } from 'comlink';

import type { ParserApi } from './parser.worker';
import type { ReadExample, SavedReading } from './section';
import type { ParseOptions, ParseResult } from './types';

let parser: Remote<ParserApi> | undefined;

/** The worker starts on first use. */
function worker(): Remote<ParserApi> {
  parser ??= wrap<ParserApi>(
    new Worker(new URL('./parser.worker.ts', import.meta.url), {
      type: 'module',
      name: 'parser',
    }),
  );
  return parser;
}

/** `readSection` off the main thread. */
export function readSectionInWorker(
  text: string,
  headings: number[],
  saved?: Record<number, SavedReading>,
): Promise<ReadExample[]> {
  return worker().readSection(text, headings, saved);
}

/** `parseText` off the main thread. */
export function parseInWorker(
  text: string,
  options?: ParseOptions,
): Promise<ParseResult> {
  return worker().parseText(text, options);
}
