import { Link } from '@tanstack/react-router';
import {
  BookOpenIcon,
  ClipboardTextIcon,
  PuzzlePieceIcon,
  type Icon,
} from '@phosphor-icons/react';

import { PageHeader } from '@/components/layouts/page-header';
import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DueToday } from '@/features/study';

import { useHome } from '../api';
import { ContinueReading } from '../components/continue-reading';
import { RecentNotes } from '../components/recent-notes';

type StartOption = {
  icon: Icon;
  to: '/books' | '/study';
  title: string;
  body: string;
  action: string;
  primary?: boolean;
};

const START_OPTIONS: StartOption[] = [
  {
    icon: BookOpenIcon,
    to: '/books',
    title: 'Open an EPUB or PDF',
    body: 'Read it with the board alongside: select moves and play through them. The file stays on this device.',
    action: 'Import a book',
    primary: true,
  },
  {
    icon: PuzzlePieceIcon,
    to: '/study',
    title: 'Solve puzzles',
    body: 'Choose a level and a topic. Thousands are built in, and they work offline.',
    action: 'Choose puzzles',
  },
  {
    icon: ClipboardTextIcon,
    to: '/books',
    title: 'Paste moves',
    body: 'Copy moves from anywhere. Anything unreadable is flagged, never guessed.',
    action: 'Paste moves',
  },
];

export function HomePage() {
  const home = useHome();
  if (!home) return null;
  if (home.isNew) return <Welcome />;
  const { reading, notes } = home;
  return (
    <>
      <PageHeader title="Home" />
      <div className="flex max-w-5xl flex-col gap-8 p-6 desk:p-7">
        {reading ? (
          <ContinueReading reading={reading} />
        ) : (
          <Card
            variant="dashed"
            className="flex flex-wrap items-center gap-4 p-5"
          >
            <p className="min-w-0 flex-1 text-dim">
              Add a book to read it with the board following along.
            </p>
            <Link
              to="/books"
              className={buttonVariants({ variant: 'primary' })}
            >
              Import a book
            </Link>
          </Card>
        )}
        <DueToday />
        {notes.length > 0 && <RecentNotes notes={notes} />}
      </div>
    </>
  );
}

function Welcome() {
  return (
    <div className="mx-auto w-full max-w-5xl p-6 desk:p-7">
      <p className="eyebrow text-muted-foreground">Get started</p>
      <h1 className="mt-1 font-serif text-display font-semibold">
        Read with the board following along
      </h1>
      <p className="mt-2 max-w-xl text-dim">
        Pick a way in. Your books and notes stay on this device, and no account
        is needed.
      </p>

      <ul className="mt-6 grid gap-[18px] md:grid-cols-3">
        {START_OPTIONS.map(
          ({ icon: Icon, to, title, body, action, primary }) => (
            <li key={title}>
              <Card as="article" className="flex h-full flex-col p-5">
                <Icon size={22} className="text-primary" aria-hidden />
                <h2 className="mt-3 font-serif text-[18px] font-semibold">
                  {title}
                </h2>
                <p className="mt-1 mb-5 text-dim">{body}</p>
                <Link
                  to={to}
                  className={buttonVariants({
                    variant: primary ? 'primary' : 'secondary',
                    className: 'mt-auto self-start',
                  })}
                >
                  {action}
                </Link>
              </Card>
            </li>
          ),
        )}
      </ul>
    </div>
  );
}
