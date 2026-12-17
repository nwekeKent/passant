import { createFileRoute } from '@tanstack/react-router';

import { OpeningsPage } from '@/features/study/pages';

export const Route = createFileRoute('/study/openings/')({
  component: OpeningsPage,
});
