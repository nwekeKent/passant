import { createFileRoute } from '@tanstack/react-router';

import { PastePgnPage } from '@/features/analysis';

export const Route = createFileRoute('/analysis/new')({
  component: PastePgnPage,
});
