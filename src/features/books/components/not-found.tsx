import { Link } from '@tanstack/react-router';

import { PageHeader } from '@/components/layouts/page-header';
import { buttonVariants } from '@/components/ui/button';

export function NotFound({ what }: { what: 'book' | 'example' }) {
  return (
    <>
      <PageHeader
        title={what === 'book' ? 'Book not found' : 'Example not found'}
      />
      <div className="p-6 desk:p-7">
        <p className="mb-4 text-dim">
          There's no such {what} on this device. It may have been saved in
          another browser.
        </p>
        <Link to="/books" className={buttonVariants({ variant: 'primary' })}>
          See your books
        </Link>
      </div>
    </>
  );
}
