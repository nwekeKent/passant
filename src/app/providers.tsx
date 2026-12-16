import { useState, type ReactNode } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';

import { Toaster } from '@/components/ui/toaster';
import { useApplyAppearance } from '@/hooks';
import { createQueryClient } from '@/lib/query-client';

import { UpdatePrompt } from './update-prompt';

function AppearanceController() {
  useApplyAppearance();
  return null;
}

// App-wide providers. Keep src/test/render.tsx in step with this.
export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(createQueryClient);
  return (
    <QueryClientProvider client={queryClient}>
      <AppearanceController />
      {children}
      <Toaster />
      <UpdatePrompt />
    </QueryClientProvider>
  );
}
