import { useEffect, useMemo, useState } from 'react';

import { adoptSaved } from '@/lib/chess/move-tree';
import type { Example } from '@/lib/db';
import type { OpenEpub } from '@/lib/epub/open';
import { placeText, type SectionText } from '@/lib/epub/text';
import {
  readSectionInWorker,
  type ReadExample,
  type SavedReading,
} from '@/lib/parser';

/** A game or line in the text, and the copy of it that's been opened. */
export type FoundExample = ReadExample & { saved?: Example };

/** What the reader has said about this section's examples. */
export function savedReadings(
  examples: Example[],
  page: number,
): Record<number, SavedReading> {
  return Object.fromEntries(
    examples
      .filter((e) => e.page === page && e.textStart !== undefined)
      .map(({ textStart, start, fixes }) => [
        textStart,
        {
          ...(start.source !== 'initial' && {
            startFen: start.fen,
            source: start.source as SavedReading['source'],
          }),
          fixes,
        },
      ]),
  );
}

/** Use the ids of the moves as they were saved. */
export function matchSaved(found: ReadExample, saved?: Example): FoundExample {
  if (!saved) return found;
  const { tree, ids } = adoptSaved(found.tree, saved.tree);
  const idOf = (id: string) => ids.get(id) ?? id;
  return {
    ...found,
    saved,
    tree,
    tokens: found.tokens.map((token) => ({
      ...token,
      ...(token.nodeId && { nodeId: idOf(token.nodeId) }),
      ...(token.hint?.at && {
        hint: { ...token.hint, at: idOf(token.hint.at) },
      }),
    })),
  };
}

/** A section of an EPUB with the games and lines in it. */
export function useSection(
  epub: OpenEpub | undefined,
  page: number,
  examples: Example[],
) {
  const [section, setSection] = useState<{
    page: number;
    text?: SectionText;
  }>();
  useEffect(() => {
    if (!epub) return;
    let outdated = false;
    epub.section(page).then(
      (nodes) => {
        if (!outdated) setSection({ page, text: placeText(nodes) });
      },
      () => {
        if (!outdated) setSection({ page });
      },
    );
    return () => {
      outdated = true;
    };
  }, [epub, page]);
  const shown = section?.page === page ? section : undefined;

  const text = shown?.text;
  const answers = JSON.stringify(savedReadings(examples, page));
  const [reading, setReading] = useState<{
    text: SectionText;
    found?: ReadExample[];
  }>();
  useEffect(() => {
    if (!text) return;
    let outdated = false;
    readSectionInWorker(
      text.text,
      text.headings,
      JSON.parse(answers) as Record<number, SavedReading>,
    ).then(
      (found) => {
        if (!outdated) setReading({ text, found });
      },
      () => {
        if (!outdated) setReading({ text });
      },
    );
    return () => {
      outdated = true;
    };
  }, [text, answers]);

  const read = reading && reading.text === text ? reading : undefined;
  const found = useMemo(
    () =>
      read?.found?.map((example) =>
        matchSaved(
          example,
          examples.find(
            (e) => e.page === page && e.textStart === example.start,
          ),
        ),
      ) ?? [],
    [read, examples, page],
  );

  return {
    /** Undefined while loading; without text if it couldn't be read. */
    section: shown,
    found,
    /** The text shows, but its moves couldn't be looked for. */
    failed: !!read && !read.found,
    reading: !!text && !read,
  };
}
