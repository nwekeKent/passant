import { useEffect, useRef, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';

import { Button } from '@/components/ui/button';
import { findCurrentMove, type MoveSearch } from '@/hooks';
import type { Book, Chapter, Example } from '@/lib/db';
import { READER_FONT, useSettingsStore } from '@/store/settings-store';

import { useOpenBook, useSaveProgress } from '../api';
import { useSelectedText } from '../hooks/use-selected-text';
import { exampleTitle } from '../lib/example-title';
import { pageLabel } from '../lib/page-label';
import { EpubSection } from './epub-section';
import { MissingFile } from './missing-file';
import { PasteMoves } from './paste-moves';
import { PdfPage } from './pdf-page';
import { ReaderExample } from './reader-example';
import { ReaderToolbar } from './reader-toolbar';

export type ReaderSearch = MoveSearch & {
  /** PDF page, or section of an EPUB. */
  page?: number;
  /** The example on the board, at `ply` or `node`. */
  example?: number;
};

const ZOOMS = [0.75, 1, 1.25, 1.5, 2, 2.5];

type ReaderProps = {
  book: Book;
  chapters: Chapter[];
  examples: Example[];
  search: ReaderSearch;
};

/** The book on the left, its moves on the board on the right (B3). */
export function Reader({ book, chapters, examples, search }: ReaderProps) {
  const navigate = useNavigate();
  const text = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const selected = useSelectedText(text);
  const [draft, setDraft] = useState<{ text: string; page: number }>();
  const [zoom, setZoom] = useState(1);
  const fontSize = useSettingsStore((s) => s.readerFontSize);
  const setFontSize = useSettingsStore((s) => s.setReaderFontSize);
  const { opened, error } = useOpenBook(book.id, !!book.fileBlob);

  const pageCount = book.pageCount ?? 1;
  const page = Math.min(Math.max(search.page ?? 1, 1), pageCount);
  const example = examples.find((e) => e.id === search.example);
  const at = example && findCurrentMove(example.tree, search);
  useSaveProgress(book.id, {
    page,
    exampleId: example?.id,
    nodeId: at ?? undefined,
  });

  const go = (next: ReaderSearch, replace = false) =>
    void navigate({
      to: '/books/$bookId/read',
      params: { bookId: String(book.id) },
      search: next,
      replace,
    });

  function turnTo(next: number) {
    if (next === page) return;
    document.getSelection()?.removeAllRanges();
    scroller.current?.scrollTo({ top: 0 });
    go({ ...search, page: next });
  }

  function readSelection() {
    setDraft({ text: selected, page });
  }

  // On a narrow screen the board is below the page.
  const focusPanel = draft ?? search.example;
  useEffect(() => {
    if (focusPanel) panel.current?.scrollIntoView({ block: 'nearest' });
  }, [focusPanel]);

  const isPdf = book.format === 'pdf';
  const zoomAt = ZOOMS.indexOf(zoom);
  const smaller = isPdf
    ? zoomAt > 0 && (() => setZoom(ZOOMS[zoomAt - 1]))
    : fontSize > READER_FONT.min && (() => setFontSize(fontSize - 1));
  const larger = isPdf
    ? zoomAt < ZOOMS.length - 1 && (() => setZoom(ZOOMS[zoomAt + 1]))
    : fontSize < READER_FONT.max && (() => setFontSize(fontSize + 1));

  const list = (
    <ExampleList
      book={book}
      examples={examples}
      onOpen={({ id, page: from }) => go({ page: from ?? page, example: id })}
    />
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(400px,500px)] lg:grid-rows-[minmax(0,1fr)]">
      <section aria-label="Book" className="flex min-w-0 flex-col lg:min-h-0">
        <ReaderToolbar
          unit={isPdf ? 'Page' : 'Section'}
          page={page}
          pageCount={pageCount}
          chapters={chapters}
          onPage={turnTo}
          onSmaller={smaller || undefined}
          onLarger={larger || undefined}
        />
        <div
          ref={scroller}
          className="min-h-60 flex-1 p-4 sm:p-6 lg:overflow-y-auto"
        >
          <div ref={text}>
            {!book.fileBlob ? (
              <MissingFile bookId={book.id} />
            ) : error ? (
              <p role="alert" className="text-error">
                ✗ {error}
              </p>
            ) : !opened ? (
              <p role="status" className="text-dim">
                Opening the book…
              </p>
            ) : opened.format === 'pdf' ? (
              <PdfPage pdf={opened.pdf} page={page} zoom={zoom} />
            ) : (
              <EpubSection epub={opened.epub} page={page} fontSize={fontSize} />
            )}
          </div>
        </div>
        {opened && (
          <div className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t border-line bg-surface px-4 py-2.5 sm:px-6">
            <p className="min-w-0 flex-1 text-dim">
              {selected
                ? 'Ready to put on the board.'
                : 'Select moves in the text to put them on the board.'}
            </p>
            {selected ? (
              <Button
                variant="primary"
                // Pressing the button must not clear the selection.
                onMouseDown={(event) => event.preventDefault()}
                onClick={readSelection}
              >
                Read selected moves
              </Button>
            ) : (
              <Button
                onClick={() =>
                  text.current &&
                  document.getSelection()?.selectAllChildren(text.current)
                }
              >
                {isPdf ? 'Select whole page' : 'Select whole section'}
              </Button>
            )}
          </div>
        )}
      </section>

      <section
        ref={panel}
        aria-label="Board"
        className="flex min-w-0 flex-col gap-4 border-t border-line p-4 sm:p-6 lg:overflow-y-auto lg:border-t-0 lg:border-l"
      >
        {draft ? (
          <>
            <div className="flex items-center gap-2">
              <h2 className="flex-1 font-semibold">
                From {pageLabel(book, draft.page).toLowerCase()}
              </h2>
              <Button variant="ghost" onClick={() => setDraft(undefined)}>
                Cancel
              </Button>
            </div>
            <PasteMoves
              // A new selection starts afresh.
              key={`${draft.page}:${draft.text}`}
              stacked
              book={book}
              exampleCount={examples.length}
              from={example && { example, at: at ?? null }}
              selection={draft}
              onAdded={({ exampleId, nodeId }) => {
                setDraft(undefined);
                go({
                  page,
                  example: exampleId,
                  ...(nodeId && { node: nodeId }),
                });
              }}
            />
          </>
        ) : search.example ? (
          <ReaderExample
            key={search.example}
            exampleId={search.example}
            book={book}
            search={search}
            onNavigate={(next, { replace }) =>
              go({ page, example: search.example, ...next }, replace)
            }
            onClose={() => go({ page })}
            fallback={list}
          />
        ) : (
          list
        )}
      </section>
    </div>
  );
}

function ExampleList({
  book,
  examples,
  onOpen,
}: {
  book: Book;
  examples: Example[];
  onOpen: (example: Example) => void;
}) {
  if (examples.length === 0) {
    return (
      <>
        <h2 className="font-semibold">No moves on the board yet</h2>
        <ol className="flex list-decimal flex-col gap-2 pl-5 text-dim">
          <li>Find a game or a line in the book.</li>
          <li>Drag across its moves to select them.</li>
          <li>Press “Read selected moves” and check what was read.</li>
        </ol>
      </>
    );
  }
  return (
    <>
      <h2 className="font-semibold">Examples from this book</h2>
      <ul className="divide-y divide-line-soft overflow-hidden rounded-lg border border-line bg-card">
        {examples.map((example) => (
          <li key={example.id}>
            <button
              type="button"
              onClick={() => onOpen(example)}
              className="flex min-h-11 w-full items-baseline gap-4 px-4 py-3 text-left -outline-offset-2 hover:bg-raised"
            >
              <span className="min-w-0 font-semibold break-words">
                {exampleTitle(example)}
              </span>
              {example.page && (
                <span className="ml-auto shrink-0 text-meta text-muted-foreground">
                  {pageLabel(book, example.page)}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
