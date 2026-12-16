import { createFileRoute } from '@tanstack/react-router';

import { SessionPage } from '@/features/study';

export const Route = createFileRoute('/study/session')({
  component: SessionPage,
});
