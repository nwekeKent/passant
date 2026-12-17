import { useDeferredValue, useMemo, useState } from 'react';
import { Link } from '@tanstack/react-router';

import { MiniBoard } from '@/components/chess';
import { PageHeader } from '@/components/layouts/page-header';
import { Input } from '@/components/ui/input';
import { lineToTree } from '@/lib/chess/line';
import { endOfMainLine, fenAt } from '@/lib/chess/move-tree';
import {
  familiesOf,
  searchLines,
  type Guide,
  type OpeningLine,
} from '@/lib/openings/catalog';

import { useGuides, useLines, useNamedLines } from '../api';
import { LineList } from '../components/line-list';

/** Choose an opening to learn (S5). */
export function OpeningsPage() {
  const lines = useLines();
  const guides = useGuides();
  const named = useNamedLines();
  return (
    <>
      <PageHeader
        title="Openings"
        breadcrumb={
          <Link to="/study" className="hover:underline">
            Study
          </Link>
        }
      />
      <div className="flex max-w-5xl flex-col gap-8 p-6 desk:p-7">
        {lines && lines.length > 0 && (
          <section aria-labelledby="learning">
            <Heading id="learning">You're learning</Heading>
            <LineList lines={lines} />
          </section>
        )}
        <section aria-labelledby="popular">
          <Heading id="popular">Popular openings</Heading>
          <p className="mb-4 text-dim">
            With the plans for both sides, and what to watch for.
          </p>
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
            {guides.data?.map((guide) => (
              <li key={guide.id}>
                <GuideCard guide={guide} />
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="all">
          <Heading id="all">All named openings</Heading>
          {named.data && <Search lines={named.data} />}
        </section>
        {(guides.isError || named.isError) && (
          <p role="alert" className="text-error">
            ✗ The openings couldn't be loaded. Reload the page to try again.
          </p>
        )}
      </div>
    </>
  );
}

function Heading({ id, children }: { id: string; children: string }) {
  return (
    <h2 id={id} className="mb-2 font-serif text-[18px] font-semibold">
      {children}
    </h2>
  );
}

function GuideCard({ guide }: { guide: Guide }) {
  const tree = lineToTree(guide.lines[0].moves.slice(0, guide.board).join('_'));
  return (
    <Link
      to="/study/openings/$opening"
      params={{ opening: guide.id }}
      className="flex h-full flex-col gap-2.5 rounded-lg border border-line bg-card p-3 hover:bg-raised"
    >
      <span aria-hidden className="pointer-events-none">
        <MiniBoard
          fen={fenAt(tree, endOfMainLine(tree))}
          orientation={guide.side}
          label=""
          className="w-full"
        />
      </span>
      <span>
        <span className="block font-semibold">{guide.name}</span>
        <span className="block text-meta text-dim">
          For {guide.side === 'white' ? 'White' : 'Black'}
        </span>
      </span>
    </Link>
  );
}

const SHOWN = 24;

function Search({ lines }: { lines: OpeningLine[] }) {
  const [query, setQuery] = useState('');
  const wanted = useDeferredValue(query);
  const families = useMemo(
    () => familiesOf(searchLines(lines, wanted)),
    [lines, wanted],
  );
  // Without a search, the ones with the most lines come first.
  const shown = wanted.trim()
    ? families
    : [...families].sort((a, b) => b.lines.length - a.lines.length);
  return (
    <div className="flex flex-col gap-4">
      <label className="flex max-w-sm flex-col gap-1.5">
        <span className="font-semibold">Search by name</span>
        <Input
          type="search"
          value={query}
          placeholder="Grünfeld, Dragon, Evans…"
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => setQuery(event.target.value)}
          className="h-11"
        />
      </label>
      <p role="status" className="text-meta text-dim">
        {families.length === 0
          ? 'No opening has that name.'
          : `${families.length} ${families.length === 1 ? 'opening' : 'openings'}${families.length > SHOWN ? `, showing ${SHOWN}. Search to find the rest.` : ''}`}
      </p>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-2">
        {shown.slice(0, SHOWN).map((family) => (
          <li key={family.id}>
            <Link
              to="/study/openings/$opening"
              params={{ opening: family.id }}
              search={wanted.trim() ? { find: wanted.trim() } : {}}
              className="flex min-h-14 flex-col justify-center rounded-md border border-line bg-card px-3.5 py-2 hover:bg-raised"
            >
              <span className="font-semibold">{family.name}</span>
              <span className="text-meta text-dim">
                {family.lines.length}{' '}
                {family.lines.length === 1 ? 'line' : 'lines'}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
