import { useId, useState, type ReactNode } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';

import { Board } from '@/components/chess';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import {
  countMoves,
  endOfMainLine,
  getNode,
  moveLabel,
  type NodeId,
} from '@/lib/chess/move-tree';
import type { Book, Example } from '@/lib/db';
import { shiftFixes, type Fixes, type ParseResult } from '@/lib/parser';

import { useSavePastedMoves } from '../api';
import { useParsedText } from '../hooks/use-parsed-text';
import { exampleTitle } from '../lib/example-title';
import { newStart, resolveStart } from '../lib/start';
import { ReadResults } from './read-results';
import { StartPicker } from './start-picker';

type PasteMovesProps = {
  book: Book;
  /** Examples already in the book, to name the next one. */
  exampleCount: number;
  /** Opened from here, so continuing it is the default. */
  from?: { example: Example; at: NodeId };
};

/** Paste, check, add: the three steps of B6 on one screen. */
export function PasteMoves({ book, exampleCount, from }: PasteMovesProps) {
  const id = useId();
  const navigate = useNavigate();
  const save = useSavePastedMoves();

  const [text, setText] = useState('');
  const [fixes, setFixes] = useState<Fixes>({});
  const [start, setStart] = useState(() =>
    newStart(from ? 'continued' : 'initial'),
  );
  const [selected, setSelected] = useState<NodeId>(null);
  const [label, setLabel] = useState('');
  /** Undefined until typed in: then the page number found is used. */
  const [pageText, setPageText] = useState<string>();

  const fromNode = from && getNode(from.example.tree, from.at);
  const resolved = resolveStart(
    start,
    fromNode?.fenAfter ?? from?.example.tree.startFen,
  );
  const startFen = 'fen' in resolved ? resolved.fen : undefined;
  const { result, busy, failed } = useParsedText(
    text,
    startFen ? { fen: startFen, source: start.source } : undefined,
    fixes,
  );

  const shown = result && (getNode(result.tree, selected) ?? lastRead(result));
  const moves = result ? countMoves(result.tree) : 0;
  const continuing = start.source === 'continued' && from;
  const page = pageText ?? result?.pages[0]?.toString() ?? '';
  const pageNumber = /^\d{1,4}$/.test(page.trim()) ? Number(page) : undefined;
  const badPage = page.trim() !== '' && !pageNumber;

  function changeText(next: string) {
    setFixes(shiftFixes(fixes, text, next));
    setText(next);
  }

  function changeFix(at: number, fix: string | null | undefined) {
    const { [at]: _old, ...rest } = fixes;
    setFixes(fix === undefined ? rest : { ...rest, [at]: fix });
  }

  function add() {
    if (!result) return;
    const { tree } = result;
    save.mutate(
      continuing
        ? {
            bookId: book.id,
            tree,
            exampleId: continuing.example.id,
            at: continuing.at,
          }
        : {
            bookId: book.id,
            tree,
            label,
            page: pageNumber,
            source: start.source === 'continued' ? 'initial' : start.source,
          },
      {
        onSuccess: ({ exampleId, nodeId }) =>
          void navigate({
            to: '/books/$bookId/read/$exampleId',
            params: { bookId: String(book.id), exampleId: String(exampleId) },
            search: nodeId ? { node: nodeId } : {},
          }),
        onError: () => toast("The moves couldn't be saved on this device."),
      },
    );
  }

  return (
    <div className="grid items-start gap-[22px] p-4 desk:p-7 sm:p-6 lg:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_minmax(0,.9fr)]">
      <Step number={1} title="Paste the moves">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-text`} className="sr-only">
            Moves from the book
          </label>
          <Textarea
            id={`${id}-text`}
            value={text}
            onChange={(event) => changeText(event.target.value)}
            placeholder="1.e4 c5 2.Nf3 d6 …"
            spellCheck={false}
            className="h-[min(300px,40dvh)] resize-y font-mono text-notation"
          />
          <p className="text-meta text-muted-foreground">
            Copy as much as you like, page numbers and all. It stays on this
            device.
          </p>
        </div>
        <StartPicker
          value={start}
          onChange={setStart}
          continueLabel={
            from &&
            `${exampleTitle(from.example)}, ${fromNode ? `after ${moveLabel(fromNode)}` : 'from its start'}`
          }
        />
      </Step>

      <Step number={2} title="Check what was read">
        {result ? (
          <ReadResults
            result={result}
            fixes={fixes}
            currentId={shown?.id ?? null}
            onSelect={setSelected}
            onFix={changeFix}
          />
        ) : (
          <p className={failed ? 'text-error' : 'text-dim'}>
            {failed
              ? "✗ This text couldn't be read. Try a smaller part of it."
              : !startFen && text.trim()
                ? 'Finish the starting position first.'
                : 'Every move shows up here as soon as you paste.'}
          </p>
        )}
      </Step>

      <Step number={3} title="Preview and add">
        {startFen && (
          <>
            <div className="max-w-[360px]">
              <Board
                fen={shown?.fenAfter ?? startFen}
                lastMove={shown?.uci}
                label={shown ? `After ${moveLabel(shown)}` : 'Start'}
              />
            </div>
            <p className="font-mono text-notation text-dim">
              {shown ? `After ${moveLabel(shown)}` : 'Starting position'}
            </p>
          </>
        )}
        {continuing ? (
          <p>
            Goes into <strong>{book.title}</strong> ›{' '}
            <strong>{exampleTitle(continuing.example)}</strong>
          </p>
        ) : (
          <>
            <p>
              Goes into <strong>{book.title}</strong> as a new example
            </p>
            <div className="flex flex-wrap gap-3">
              <div className="flex min-w-0 flex-1 basis-40 flex-col gap-1.5">
                <label htmlFor={`${id}-label`} className="font-semibold">
                  Name
                </label>
                <Input
                  id={`${id}-label`}
                  value={label}
                  onChange={(event) => setLabel(event.target.value)}
                  placeholder={`Example ${exampleCount + 1}`}
                  autoComplete="off"
                />
              </div>
              <div className="flex w-20 flex-col gap-1.5">
                <label htmlFor={`${id}-page`} className="font-semibold">
                  Page
                </label>
                <Input
                  id={`${id}-page`}
                  value={page}
                  onChange={(event) => setPageText(event.target.value)}
                  inputMode="numeric"
                  autoComplete="off"
                  aria-invalid={badPage || undefined}
                  className="font-mono text-notation"
                />
              </div>
            </div>
          </>
        )}
        {result?.firstProblem !== undefined && moves > 0 && (
          <p className="text-dim">
            Moves that can't be read, and the ones waiting on them, are left
            out. Fix them first if you want them in.
          </p>
        )}
        <Button
          variant="primary"
          className="self-start"
          disabled={moves === 0 || busy || badPage || save.isPending}
          onClick={add}
        >
          {moves === 0
            ? 'Add moves and keep reading'
            : `Add ${moves} ${moves === 1 ? 'move' : 'moves'} and keep reading`}
        </Button>
      </Step>
    </div>
  );
}

/** The move to show first: the one before a problem, or the end of the line. */
function lastRead({ tree, tokens, firstProblem }: ParseResult) {
  const before = tokens
    .slice(0, firstProblem ?? 0)
    .findLast((t) => t.status === 'move');
  return getNode(tree, before?.nodeId ?? endOfMainLine(tree));
}

function Step({
  number,
  title,
  children,
}: {
  number: number;
  title: string;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <section aria-labelledby={id} className="flex min-w-0 flex-col gap-4">
      <h2 id={id} className="flex items-center gap-2.5 font-semibold">
        <span
          aria-hidden
          className="grid size-6 place-items-center rounded-full bg-selection font-mono text-data text-primary"
        >
          {number}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}
