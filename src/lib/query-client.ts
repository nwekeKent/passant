import { onlineManager, QueryClient } from '@tanstack/react-query';

export function createQueryClient() {
  // It assumes there's a connection until told otherwise. Opened offline, it
  // would miss the connection coming back, and nothing would be asked again.
  onlineManager.setOnline(navigator.onLine);
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: 1,
        refetchOnWindowFocus: false,
      },
    },
  });
}
