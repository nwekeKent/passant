import { createFileRoute } from '@tanstack/react-router';

import { PastePgnPage } from '@/features/analysis/pages';

export const Route = createFileRoute('/analysis/new')({
  component: PastePgnPage,
});
