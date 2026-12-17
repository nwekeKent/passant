import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

type PageHeaderProps = {
  title: string;
  /** Meta line above the title, e.g. "Books › My System". */
  breadcrumb?: ReactNode;
  /** Buttons on the right. At most one primary. */
  actions?: ReactNode;
  className?: string;
};

export function PageHeader({
  title,
  breadcrumb,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <header
      className={cn(
        'flex flex-wrap items-end gap-x-6 gap-y-3 border-b border-line px-6 py-4 desk:px-7',
        className,
      )}
    >
      <div className="min-w-0">
        {breadcrumb && (
          <p className="text-meta text-muted-foreground">{breadcrumb}</p>
        )}
        <h1 className="text-title font-semibold">{title}</h1>
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
          {actions}
        </div>
      )}
    </header>
  );
}
