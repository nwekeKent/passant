import { Outlet, createRootRoute } from '@tanstack/react-router';

import { AppShell } from '@/components/layouts/app-shell';
import { useStudyDueCount } from '@/features/study';

function Root() {
  return (
    <AppShell studyDue={useStudyDueCount()}>
      <Outlet />
    </AppShell>
  );
}

export const Route = createRootRoute({ component: Root });
