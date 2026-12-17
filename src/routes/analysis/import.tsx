import { createFileRoute } from '@tanstack/react-router';

import { ImportGamesPage } from '@/features/games/pages';

export const Route = createFileRoute('/analysis/import')({
  component: ImportGamesPage,
});
