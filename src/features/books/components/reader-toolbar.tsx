import { useId, useState, type ReactNode } from 'react';
import {
  CaretLeftIcon,
  CaretRightIcon,
  MinusIcon,
  PlusIcon,
} from '@phosphor-icons/react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { Chapter } from '@/lib/db';

type ReaderToolbarProps = {
  /** What a page is called: "Page", or "Section" in an EPUB. */
  unit: string;
  page: number;
  pageCount: number;
  chapters: Chapter[];
  onPage: (page: number) => void;
  onSmaller?: () => void;
  onLarger?: () => void;
  children?: ReactNode;
};

export function ReaderToolbar({
  unit,
  page,
  pageCount,
  chapters,
  onPage,
  onSmaller,
  onLarger,
  children,
}: ReaderToolbarProps) {
  const id = useId();
  const [typed, setTyped] = useState<string>();
  const current = chapters.findLast((c) => (c.page ?? 1) <= page);

  function go() {
    const wanted = Number(typed);
    if (Number.isInteger(wanted) && wanted >= 1) {
      onPage(Math.min(wanted, pageCount));
    }
    setTyped(undefined);
  }

  return (
    <div className="flex shrink-0 items-center gap-2 border-b border-line bg-background px-4 py-2 max-sm:gap-1 max-sm:overflow-x-auto max-sm:px-2 max-sm:py-1 sm:flex-wrap sm:px-6">
      <Button
        size="icon"
        variant="ghost"
        aria-label={`Previous ${unit.toLowerCase()}`}
        disabled={page <= 1}
        onClick={() => onPage(page - 1)}
      >
        <CaretLeftIcon aria-hidden />
      </Button>
      <form
        className="flex items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          go();
        }}
      >
        <label htmlFor={`${id}-page`} className="text-dim max-sm:sr-only">
          {unit}
        </label>
        <Input
          id={`${id}-page`}
          value={typed ?? String(page)}
          onChange={(event) => setTyped(event.target.value)}
          onBlur={go}
          inputMode="numeric"
          autoComplete="off"
          className="h-8 w-14 px-2 text-center font-mono text-notation"
        />
        <span className="whitespace-nowrap text-dim">of {pageCount}</span>
      </form>
      <Button
        size="icon"
        variant="ghost"
        aria-label={`Next ${unit.toLowerCase()}`}
        disabled={page >= pageCount}
        onClick={() => onPage(page + 1)}
      >
        <CaretRightIcon aria-hidden />
      </Button>

      {chapters.length > 1 && (
        <select
          aria-label="Contents"
          value={current?.id ?? ''}
          onChange={(event) => {
            const chapter = chapters.find(
              (c) => c.id === Number(event.target.value),
            );
            if (chapter) onPage(chapter.page ?? 1);
          }}
          className="h-8 max-w-56 min-w-32 flex-1 rounded-md border border-line-strong bg-card px-2 sm:min-w-0"
        >
          {!current && <option value="">Contents</option>}
          {chapters.map((chapter) => (
            <option key={chapter.id} value={chapter.id}>
              {chapter.title}
            </option>
          ))}
        </select>
      )}

      <div className="ml-auto flex items-center">
        {children}
        <Button
          size="icon"
          variant="ghost"
          aria-label="Smaller"
          disabled={!onSmaller}
          onClick={onSmaller}
        >
          <MinusIcon aria-hidden />
        </Button>
        <Button
          size="icon"
          variant="ghost"
          aria-label="Larger"
          disabled={!onLarger}
          onClick={onLarger}
        >
          <PlusIcon aria-hidden />
        </Button>
      </div>
    </div>
  );
}
