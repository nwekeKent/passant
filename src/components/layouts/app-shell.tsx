import type { ReactNode } from 'react';
import { useMatches } from '@tanstack/react-router';

import { BottomTabs } from './bottom-tabs';
import { LiveRegion } from './live-region';
import { NavRail } from './nav-rail';
import { NavSidebar } from './nav-sidebar';
import { TopBar } from './top-bar';

declare module '@tanstack/react-router' {
  interface StaticDataRouteOption {
    /** Collapse the nav to the icon rail so the book and board get the width. */
    focusMode?: boolean;
  }
}

type AppShellProps = {
  children: ReactNode;
  /** Cards due today, shown on the Study tab. */
  studyDue?: number;
};

export function AppShell({ children, studyDue }: AppShellProps) {
  const focusMode = useMatches({
    select: (matches) => matches.some((m) => m.staticData?.focusMode),
  });

  return (
    <div className="flex h-dvh flex-col desk:flex-row">
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-primary px-4 py-2 font-semibold text-primary-foreground focus:not-sr-only focus:absolute focus:top-3 focus:left-3"
      >
        Skip to content
      </a>

      <div className="hidden h-full shrink-0 desk:block">
        {focusMode ? (
          <NavRail studyDue={studyDue} />
        ) : (
          <NavSidebar studyDue={studyDue} />
        )}
      </div>
      <div className="shrink-0 desk:hidden">
        <TopBar studyDue={studyDue} />
      </div>

      <main
        id="main"
        tabIndex={-1}
        className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto focus:outline-none"
      >
        {children}
      </main>

      <div className="shrink-0 sm:hidden">
        <BottomTabs studyDue={studyDue} />
      </div>

      <LiveRegion />
    </div>
  );
}
