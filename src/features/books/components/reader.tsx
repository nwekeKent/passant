import { useEffect, useRef, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';

import type { Peek } from '@/components/chess';
import { Button } from '@/components/ui/button';
import { findCurrentMove, useShortcut, type MoveSearch } from '@/hooks';
import { frontierAt } from '@/lib/chess/guess';
import type { Book, Chapter, Example } from '@/lib/db';
import type { SectionText } from '@/lib/epub/text';
import { cn } from '@/lib/utils';
import { readTable, type OpeningTable } from '@/lib/parser';
import { READER_FONT, useSettingsStore } from '@/store/settings-store';

import { useOpenBook, useSaveProgress } from '../api';
import { useGuessProgress } from '../hooks/use-guess';
import type { FoundExample } from '../hooks/use-section';
import { useSelectedText } from '../hooks/use-selected-text';
import { selectedWords } from '../lib/selected-words';
import { exampleTitle } from '@/lib/books/labels';
import { pageLabel } from '@/lib/books/labels';
import { EpubPage } from './epub-page';
import { GuessToggle } from './guess-toggle';
import { MissingFile } from './missing-file';
import { PasteMoves } from './paste-moves';
import { PdfPage } from './pdf-page';
import { ReaderExample } from './reader-example';
import { ReaderToolbar } from './reader-toolbar';
import { SetStart } from './set-start';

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
  const [draft, setDraft] = useState<{
    text: string;
    page: number;
    table?: OpeningTable;
  }>();
  /** The example whose starting position is being set. */
  const [starting, setStarting] = useState<{
    found: FoundExample;
    section: SectionText;
  }>();
  const [peek, setPeek] = useState<Peek>();
  const [zoom, setZoom] = useState(1);
  const fontSize = useSettingsStore((s) => s.readerFontSize);
  const setFontSize = useSettingsStore((s) => s.setReaderFontSize);
  const { opened, error } = useOpenBook(book.id, !!book.fileBlob);

  const pageCount = book.pageCount ?? 1;
  const page = Math.min(Math.max(search.page ?? 1, 1), pageCount);
  const example = examples.find((e) => e.id === search.example);
  const at = example && findCurrentMove(example.tree, search);
  const guessing = useGuessProgress(!!book.guess, example, at ?? null);
  const hidden =
    guessing.on && example
      ? frontierAt(example.tree, guessing.ply).next
      : undefined;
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
    setStarting(undefined);
    setPeek(undefined);
    go({ ...search, page: next });
  }

  function readSelection() {
    setStarting(undefined);
    setDraft({
      text: selected,
      page,
      table: text.current ? readTable(selectedWords()) : undefined,
    });
  }

  const working = !!(draft || starting);
  useEffect(() => {
    panel.current?.scrollTo({ top: 0 });
  }, [working, search.example]);

  /** Over to the board from the book, or back to the current move. */
  function switchSides() {
    if (panel.current?.contains(document.activeElement)) {
      const move = text.current?.querySelector<HTMLElement>(
        '[aria-current="true"]',
      );
      (move ?? scroller.current)?.focus();
    } else panel.current?.focus();
  }
  useShortcut('b', switchSides);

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
    // On a narrow screen the board is pinned on top and the book scrolls beneath
    // it (X6); reading a selection or setting up a position takes the screen.
    <div className="flex min-h-[560px] flex-1 flex-col lg:grid lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_minmax(400px,500px)] lg:grid-rows-[minmax(0,1fr)]">
      <section
        aria-label="Book"
        className={cn(
          'flex min-h-0 min-w-0 flex-1 flex-col max-lg:order-2',
          working && 'max-lg:hidden',
        )}
      >
        {/* A book can have hundreds of moves to tab through. */}
        <button
          type="button"
          aria-keyshortcuts="b"
          onClick={switchSides}
          className="sr-only z-10 rounded-md bg-primary font-semibold text-primary-foreground focus:not-sr-only focus:absolute focus:m-2 focus:px-4 focus:py-2"
        >
          Go to the board (B)
        </button>
        <ReaderToolbar
          unit={isPdf ? 'Page' : 'Section'}
          page={page}
          pageCount={pageCount}
          chapters={chapters}
          onPage={turnTo}
          onSmaller={smaller || undefined}
          onLarger={larger || undefined}
        >
          <GuessToggle book={book} />
        </ReaderToolbar>
        <div
          ref={scroller}
          tabIndex={-1}
          className="relative min-h-0 flex-1 overflow-y-auto p-4 outline-none sm:p-6"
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
              <div className="relative">
                {hidden && (
                  <p className="absolute inset-x-0 top-0 rounded-lg border border-dashed border-line-strong p-5 text-dim">
                    The page is covered while you guess, so it can't give the
                    next move away. Stop guessing to see it again.
                  </p>
                )}
                <div className={hidden && 'invisible'}>
                  <PdfPage pdf={opened.pdf} page={page} zoom={zoom} />
                </div>
              </div>
            ) : (
              <EpubPage
                epub={opened.epub}
                book={book}
                page={page}
                examples={examples}
                fontSize={fontSize}
                current={example}
                at={at ?? null}
                hidden={hidden}
                scroller={scroller}
                onOpen={(id, move) => {
                  setDraft(undefined);
                  setStarting(undefined);
                  go({ page, example: id, ...move });
                }}
                onSetStart={(found, section) => {
                  setDraft(undefined);
                  setStarting({ found, section });
                }}
                onPeek={setPeek}
              />
            )}
          </div>
        </div>
        {opened && (
          <div
            className={cn(
              'flex flex-wrap items-center gap-3 border-t border-line bg-surface px-4 py-2.5 sm:px-6',
              // Beside a pinned board, the text needs the room more.
              search.example && !selected && 'max-sm:hidden',
            )}
          >
            <p className="min-w-0 flex-1 text-dim">
              {selected
                ? 'Ready to put on the board.'
                : isPdf
                  ? 'Select moves in the text to put them on the board.'
                  : 'Press a move to see it on the board.'}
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
        tabIndex={-1}
        aria-label="Board"
        className={cn(
          'relative flex min-w-0 flex-col gap-4 overflow-y-auto border-line p-4 -outline-offset-2 sm:p-6 lg:border-l',
          working
            ? 'max-lg:flex-1'
            : search.example
              ? 'max-lg:order-1 max-lg:h-[calc(36dvh+5.5rem)] max-lg:shrink-0 max-lg:border-b max-lg:pt-2'
              : 'max-lg:order-3 max-lg:max-h-[40%] max-lg:shrink-0 max-lg:border-t',
        )}
      >
        {starting ? (
          <SetStart
            key={`${page}:${starting.found.start}`}
            book={book}
            page={page}
            {...starting}
            from={example && { example, at: at ?? null }}
            onCancel={() => setStarting(undefined)}
            onSaved={(id) => {
              setStarting(undefined);
              go({ page, example: id });
            }}
          />
        ) : draft ? (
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
            guessing={guessing}
            peek={peek}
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
        {book.format === 'epub' ? (
          <p className="text-dim">
            Press any move in the text to put it on the board. If a game isn't
            picked up, select its moves and press “Read selected moves”.
          </p>
        ) : (
          <ol className="flex list-decimal flex-col gap-2 pl-5 text-dim">
            <li>Find a game or a line in the book.</li>
            <li>Drag across its moves to select them.</li>
            <li>Press “Read selected moves” and check what was read.</li>
          </ol>
        )}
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
