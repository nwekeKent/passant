import { Link } from '@tanstack/react-router';
import {
  BookOpenIcon,
  ClipboardTextIcon,
  type Icon,
} from '@phosphor-icons/react';

import { buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

type StartOption = {
  icon: Icon;
  title: string;
  body: string;
  action: string;
  primary?: boolean;
};

const START_OPTIONS: StartOption[] = [
  {
    icon: BookOpenIcon,
    title: 'Open an EPUB or PDF',
    body: 'Read it with the board alongside: select moves and play through them. The file stays on this device.',
    action: 'Import a book',
    primary: true,
  },
  {
    icon: ClipboardTextIcon,
    title: 'Paste moves',
    body: 'Copy moves from anywhere. Anything unreadable is flagged, never guessed.',
    action: 'Paste moves',
  },
];

export function HomePage() {
  return (
    <div className="mx-auto w-full max-w-5xl p-6 desk:p-7">
      <p className="overline text-muted-foreground">Get started</p>
      <h1 className="mt-1 font-serif text-display font-semibold">
        Read with the board following along
      </h1>
      <p className="mt-2 max-w-xl text-dim">
        Pick a way in. Your books and notes stay on this device, and no account
        is needed.
      </p>

      <ul className="mt-6 grid gap-[18px] md:grid-cols-2">
        {START_OPTIONS.map(({ icon: Icon, title, body, action, primary }) => (
          <li key={title}>
            <Card as="article" className="flex h-full flex-col p-5">
              <Icon size={22} className="text-primary" aria-hidden />
              <h2 className="mt-3 font-serif text-[18px] font-semibold">
                {title}
              </h2>
              <p className="mt-1 mb-5 text-dim">{body}</p>
              <Link
                to="/books"
                className={buttonVariants({
                  variant: primary ? 'primary' : 'secondary',
                  className: 'mt-auto self-start',
                })}
              >
                {action}
              </Link>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
