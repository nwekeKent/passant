import { useDeferredValue, useMemo, useState } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';

import { PageHeader } from '@/components/layouts/page-header';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { lineIdentity } from '@/lib/db';
import type { Side } from '@/lib/chess/position';
import {
  familiesOf,
  hasMoveFor,
  searchLines,
  type Guide,
  type OpeningLine,
} from '@/lib/openings/catalog';

import { useAddLines, useGuides, useLines, useNamedLines } from '../api';
import { LineMoves } from '../components/line-moves';

export type OpeningSearch = {
  /** The side you'll play. Without it, the one that chooses the opening. */
  as?: Side;
  /** What was searched for on the way here. */
  find?: string;
};

/** One opening: its plans, and the lines to learn (S5). */
export function OpeningPage({
  id,
  search,
}: {
  id: string;
  search: OpeningSearch;
}) {
  const guides = useGuides();
  const named = useNamedLines();
  const families = useMemo(
    () => named.data && familiesOf(named.data),
    [named.data],
  );
  const guide = guides.data?.find((g) => g.id === id);
  const own = families?.filter((family) =>
    guide ? guide.families.includes(family.name) : family.id === id,
  );
  const failed = guides.isError || named.isError;
  if (!failed && (!guides.data || !own)) return null;
  const name = guide?.name ?? own?.[0]?.name;
  return (
    <>
      <PageHeader
        title={name ?? 'Opening not found'}
        breadcrumb={
          <Link to="/study/openings" className="hover:underline">
            Openings
          </Link>
        }
      />
      {failed ? (
        <p role="alert" className="p-6 text-error desk:p-7">
          ✗ The openings couldn't be loaded. Reload the page to try again.
        </p>
      ) : name ? (
        <Opening
          key={id}
          id={id}
          guide={guide}
          name={name}
          lines={own!.flatMap((family) => family.lines)}
          search={search}
        />
      ) : (
        <div className="p-6 desk:p-7">
          <Link
            to="/study/openings"
            className={buttonVariants({ variant: 'primary' })}
          >
            See all openings
          </Link>
        </div>
      )}
    </>
  );
}

function Opening({
  id,
  guide,
  name,
  lines,
  search,
}: {
  id: string;
  guide?: Guide;
  name: string;
  lines: OpeningLine[];
  search: OpeningSearch;
}) {
  const navigate = useNavigate();
  const learning = useLines();
  const add = useAddLines();
  const side =
    search.as ??
    guide?.side ??
    (/Defense|Countergambit|Accepted|Declined/.test(name) ? 'black' : 'white');
  const [chosen, setChosen] = useState<ReadonlyMap<string, OpeningLine>>(
    new Map(),
  );
  if (!learning) return null;
  const known = new Map(learning.map((line) => [lineIdentity(line), line.id]));
  const keyOf = ({ moves }: OpeningLine) => lineIdentity({ side, moves });

  function toggle(line: OpeningLine) {
    const next = new Map(chosen);
    if (!next.delete(keyOf(line))) next.set(keyOf(line), line);
    setChosen(next);
  }

  function learn() {
    const wanted = [...chosen.values()];
    add.mutate(
      wanted.map(({ name, moves, guide }) => ({
        name,
        moves,
        side,
        ...(guide && { guide }),
      })),
      {
        onSuccess: ([first]) => {
          toast(
            wanted.length === 1
              ? 'Line added. Its cards start tomorrow.'
              : `${wanted.length} lines added. Their cards start tomorrow.`,
          );
          void navigate({
            to: '/study/lines/$lineId',
            params: { lineId: String(first) },
          });
        },
        onError: () => toast("That couldn't be saved on this device."),
      },
    );
  }

  const list = { side, known, keyOf, chosen, onToggle: toggle };
  return (
    <div className="flex max-w-3xl flex-col gap-7 p-6 desk:p-7">
      {guide && (
        <div className="flex flex-col gap-4">
          <p className="font-serif text-book">{guide.intro}</p>
          <dl className="grid gap-4 sm:grid-cols-2">
            <Plan title="White's plan">{guide.white}</Plan>
            <Plan title="Black's plan">{guide.black}</Plan>
            <Plan title="Watch for">{guide.watchFor}</Plan>
          </dl>
        </div>
      )}
      <label className="flex items-center gap-2.5 font-medium">
        You play
        <select
          value={side}
          onChange={({ target }) => {
            setChosen(new Map());
            void navigate({
              to: '/study/openings/$opening',
              params: { opening: id },
              search: { ...search, as: target.value as Side },
              replace: true,
              resetScroll: false,
            });
          }}
          className="h-11 rounded-md border border-line-strong bg-card px-2.5 font-normal"
        >
          <option value="white">White</option>
          <option value="black">Black</option>
        </select>
      </label>
      {guide && (
        <section aria-labelledby="main-lines">
          <h2
            id="main-lines"
            className="mb-2 font-serif text-[18px] font-semibold"
          >
            Main lines
          </h2>
          <Lines
            {...list}
            // The opening's name is at the top of the page already.
            strip={`${guide.name}: `}
            lines={guide.lines}
          />
        </section>
      )}
      <NamedLines
        {...list}
        lines={lines}
        title={guide ? 'More named lines' : 'Named lines'}
        find={search.find}
      />
      <div className="sticky bottom-0 -mx-6 border-t border-line bg-background px-6 py-3 desk:-mx-7 desk:px-7">
        <Button
          variant="primary"
          disabled={chosen.size === 0 || add.isPending}
          onClick={learn}
        >
          {chosen.size === 0
            ? 'Choose lines to learn'
            : `Learn ${chosen.size} ${chosen.size === 1 ? 'line' : 'lines'}`}
        </Button>
      </div>
    </div>
  );
}

function Plan({ title, children }: { title: string; children: string }) {
  return (
    <div className="last:sm:col-span-2">
      <dt className="mb-0.5 font-semibold">{title}</dt>
      <dd className="text-dim">{children}</dd>
    </div>
  );
}

type LinesProps = {
  side: Side;
  lines: OpeningLine[];
  /** The ids of lines being learned, by identity. */
  known: ReadonlyMap<string, number>;
  keyOf: (line: OpeningLine) => string;
  chosen: ReadonlyMap<string, OpeningLine>;
  onToggle: (line: OpeningLine) => void;
  strip?: string;
};

function Lines({
  lines,
  known,
  keyOf,
  chosen,
  onToggle,
  strip = '',
}: LinesProps) {
  return (
    <ul className="divide-y divide-line-soft rounded-lg border border-line bg-card">
      {lines.map((line) => {
        const key = keyOf(line);
        const id = known.get(key);
        const text = (
          <span className="min-w-0">
            <span className="block font-semibold">
              {line.name.startsWith(strip)
                ? line.name.slice(strip.length)
                : line.name}
            </span>
            <span className="block font-mono text-meta break-words text-dim">
              <LineMoves moves={line.moves} />
            </span>
          </span>
        );
        return (
          <li key={key}>
            {id === undefined ? (
              <label className="flex min-h-14 items-start gap-3 px-4 py-2.5 hover:bg-raised">
                <input
                  type="checkbox"
                  checked={chosen.has(key)}
                  onChange={() => onToggle(line)}
                  className="mt-1 size-4 shrink-0 accent-primary"
                />
                {text}
              </label>
            ) : (
              <Link
                to="/study/lines/$lineId"
                params={{ lineId: String(id) }}
                className="flex min-h-14 items-start gap-3 px-4 py-2.5 -outline-offset-2 hover:bg-raised"
              >
                <span aria-hidden className="w-4 shrink-0 text-ok">
                  ✓
                </span>
                {text}
                <span className="ml-auto shrink-0 text-meta text-ok">
                  Learning
                </span>
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}

const SHOWN = 30;

function NamedLines({
  title,
  find = '',
  lines,
  ...list
}: LinesProps & { title: string; find?: string }) {
  const [query, setQuery] = useState(find);
  const wanted = useDeferredValue(query);
  const usable = lines.filter((line) => hasMoveFor(list.side, line.moves));
  const found = searchLines(usable, wanted);
  return (
    <section aria-labelledby="named-lines" className="flex flex-col gap-3">
      <h2 id="named-lines" className="font-serif text-[18px] font-semibold">
        {title}
      </h2>
      {(usable.length > 8 || query) && (
        <label className="flex max-w-sm flex-col gap-1.5">
          <span className="font-semibold">Find a line</span>
          <Input
            type="search"
            value={query}
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => setQuery(event.target.value)}
            className="h-11"
          />
        </label>
      )}
      <p role="status" className="text-meta text-dim">
        {found.length === 0
          ? 'No line here has that name.'
          : `${found.length} ${found.length === 1 ? 'line' : 'lines'}${found.length > SHOWN ? `, showing ${SHOWN}. Search to find the rest.` : ''}`}
      </p>
      {found.length > 0 && <Lines {...list} lines={found.slice(0, SHOWN)} />}
    </section>
  );
}
