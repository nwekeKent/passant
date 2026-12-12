import type { ReactNode } from 'react';

import { Card } from '@/components/ui/card';

/** Stand-in body for a screen that a later phase builds. */
export function PagePlaceholder({
  phase,
  children,
}: {
  phase: string;
  children: ReactNode;
}) {
  return (
    <div className="p-6 desk:p-7">
      <Card variant="dashed" className="max-w-2xl px-6 py-8">
        <p className="overline text-muted-foreground">Coming in {phase}</p>
        <div className="mt-2 text-dim">{children}</div>
      </Card>
    </div>
  );
}
