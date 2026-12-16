import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Popover } from '@base-ui/react/popover';

import type { Peek } from '@/components/chess';
import { Button } from '@/components/ui/button';
import type { MoveSearch } from '@/hooks';
import {
  getNode,
  pathTo,
  type MoveNode,
  type NodeId,
} from '@/lib/chess/move-tree';
import type { Book, Example } from '@/lib/db';
import type { OpenEpub } from '@/lib/epub/open';
import type { SectionText } from '@/lib/epub/text';
import type { ParsedToken } from '@/lib/parser';

import { answersFor, useCorrectExample } from '../hooks/use-correct-example';
import { useKeepInView } from '../hooks/use-keep-in-view';
import { useSection, type FoundExample } from '../hooks/use-section';
import type { ReadingPlace } from '../lib/reading-place';
import type { TextActions } from './book-text';
import { EpubSection } from './epub-section';
import { FixForm } from './fix-form';

type EpubPageProps = {
  epub: OpenEpub;
  book: Book;
  page: number;
  examples: Example[];
  fontSize: number;
  /** The example on the board, and where in it. */
  current?: Example;
  at: NodeId;
  /** The move being guessed. */
  hidden?: MoveNode;
  scroller: RefObject<HTMLElement | null>;
  onOpen: (exampleId: number, move: MoveSearch) => void;
  onSetStart: (found: FoundExample, section: SectionText) => void;
  onPeek: (peek?: Peek) => void;
};

/** A section of an EPUB with its moves ready to press (B3). */
export function EpubPage({
  epub,
  book,
  page,
  examples,
  fontSize,
  current,
  at,
  hidden,
  scroller,
  onOpen,
  onSetStart,
  onPeek,
}: EpubPageProps) {
  const { section, found, failed } = useSection(epub, page, examples);
  const { keep, correct } = useCorrectExample(book, page);
  const [problem, setProblem] = useState<{
    example: FoundExample;
    token: ParsedToken;
    anchor: HTMLElement;
  }>();

  const here = found.find((f) => f.saved && f.saved.id === current?.id);
  const place = useMemo<ReadingPlace | undefined>(
    () =>
      here && {
        example: here,
        currentId: at,
        played: new Set(pathTo(here.tree, at).map((n) => n.id)),
        hidden,
      },
    [here, at, hidden],
  );
  useKeepInView(scroller, place);

  const show = (example: FoundExample, nodeId: string | null) => {
    const open = (id: number) => onOpen(id, nodeId ? { node: nodeId } : {});
    onPeek(undefined);
    if (
      example.saved &&
      (nodeId === null || getNode(example.saved.tree, nodeId))
    ) {
      open(example.saved.id);
    } else keep(example, open);
  };

  // The text is only drawn again when what it shows changes, so what its
  // buttons call has to stay the same.
  const handlers: TextActions = {
    onMove: show,
    onProblem: (example, token, anchor) =>
      setProblem({ example, token, anchor }),
    onHint: (example, token) =>
      onPeek(
        example && example === here && token?.hint
          ? {
              fen: token.hint.fen,
              lastMove: token.hint.uci,
              highlight: 'hint',
            }
          : undefined,
      ),
  };
  const latest = useRef(handlers);
  useEffect(() => {
    latest.current = handlers;
  });
  const [actions] = useState<TextActions>(() => ({
    onMove: (...args) => latest.current.onMove(...args),
    onProblem: (...args) => latest.current.onProblem(...args),
    onHint: (...args) => latest.current.onHint(...args),
  }));

  if (!section) {
    return (
      <p role="status" className="text-dim">
        Opening the section…
      </p>
    );
  }
  const { text } = section;

  function fix(value: string | null) {
    if (!text || !problem) return;
    const { example, token } = problem;
    const answers = answersFor(example);
    const fixes = {
      ...answers.fixes,
      [token.start - example.start]: value,
    };
    setProblem(undefined);
    correct(text, example, { ...answers, fixes }, (id, again) => {
      const upTo = again.tokens.findLast(
        (t) => t.nodeId && t.start <= token.start,
      );
      onOpen(id, upTo?.nodeId ? { node: upTo.nodeId } : {});
    });
  }

  function undo(example: FoundExample) {
    if (!text) return;
    correct(text, example, { ...answersFor(example), fixes: {} }, (id) =>
      onOpen(id, {}),
    );
  }

  return (
    <>
      <EpubSection
        epub={epub}
        nodes={text?.nodes}
        found={found}
        place={place}
        fontSize={fontSize}
        {...actions}
      />
      <div className="mx-auto mt-4 flex max-w-[42rem] flex-col gap-2 text-dim">
        {failed && (
          <p role="alert">
            The moves in this section couldn't be looked for. Select some and
            press “Read selected moves” instead.
          </p>
        )}
        {found.map((example) => {
          const fixes = Object.keys(example.saved?.fixes ?? {}).length;
          const moved =
            example.saved && example.saved.start.source !== 'initial';
          if (!fixes && !moved) return null;
          const { label } = example.saved!;
          return (
            <div
              key={example.start}
              className="flex flex-wrap items-center gap-2"
            >
              <p className="min-w-0 flex-1">
                {label}:{' '}
                {[
                  moved && 'starts from a position you set',
                  fixes > 0 && `${fixes} corrected by you`,
                ]
                  .filter(Boolean)
                  .join(', ')}
              </p>
              {moved && (
                <Button
                  size="sm"
                  onClick={() => text && onSetStart(example, text)}
                >
                  Change the start
                </Button>
              )}
              {fixes > 0 && (
                <Button size="sm" onClick={() => undo(example)}>
                  Undo corrections
                </Button>
              )}
            </div>
          );
        })}
      </div>

      <Popover.Root
        open={!!problem}
        onOpenChange={(open) => !open && setProblem(undefined)}
      >
        <Popover.Portal>
          <Popover.Positioner
            anchor={problem?.anchor}
            sideOffset={6}
            collisionPadding={12}
            className="z-50"
          >
            <Popover.Popup className="flex w-[min(340px,calc(100vw-24px))] flex-col gap-3 rounded-lg border border-line bg-card p-4 text-foreground shadow-pop outline-none">
              {problem && (
                <>
                  <div>
                    <Popover.Title className="font-semibold">
                      Can't read{' '}
                      <span className="font-mono">{problem.token.text}</span>
                    </Popover.Title>
                    {problem.token.note && (
                      <Popover.Description className="text-dim">
                        {problem.token.note}
                      </Popover.Description>
                    )}
                  </div>
                  <FixForm
                    key={problem.token.start}
                    token={problem.token}
                    onFix={fix}
                  />
                  <Button
                    size="sm"
                    className="self-start"
                    onClick={() => {
                      if (text) onSetStart(problem.example, text);
                      setProblem(undefined);
                    }}
                  >
                    Set the starting position
                  </Button>
                </>
              )}
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </>
  );
}
