import { useQuery } from '@tanstack/react-query';

import type { StackItem } from '../types';

// Query keys for this feature. Mutations invalidate `aboutKeys.all`.
export const aboutKeys = {
  all: ['about'] as const,
  stack: () => [...aboutKeys.all, 'stack'] as const,
};

const STACK: StackItem[] = [
  { icon: '⚡', name: 'Vite', description: 'Fast build tool and dev server' },
  {
    icon: '🧭',
    name: 'TanStack Router',
    description: 'Type-safe file-based routing',
  },
  {
    icon: '🔄',
    name: 'TanStack Query',
    description: 'Server state, caching and mutations',
  },
  { icon: '🎨', name: 'Tailwind CSS', description: 'Utility-first styling' },
  {
    icon: '📖',
    name: 'Storybook',
    description: 'Component-driven development and documentation',
  },
];

// Example data hook. A real one calls your API client here, e.g.
// `queryFn: () => apiClient.get<StackItem[]>('/stack')`.
async function fetchStack(): Promise<StackItem[]> {
  return STACK;
}

export function useStack() {
  return useQuery({ queryKey: aboutKeys.stack(), queryFn: fetchStack });
}
