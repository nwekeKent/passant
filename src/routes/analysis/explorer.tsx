import { createFileRoute } from '@tanstack/react-router';

import { ExplorerPage } from '@/features/analysis/pages';
import { parseLineSearch } from '@/hooks';

export const Route = createFileRoute('/analysis/explorer')({
  validateSearch: parseLineSearch,
  component: Explorer,
});

function Explorer() {
  return <ExplorerPage search={Route.useSearch()} />;
}
