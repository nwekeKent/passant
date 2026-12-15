import { createFileRoute } from '@tanstack/react-router';

import { GameListPage } from '@/features/analysis';

export const Route = createFileRoute('/analysis/')({
  component: GameListPage,
});
