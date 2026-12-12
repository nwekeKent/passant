import { useCallback, useState } from 'react';

// Example UI hook: owns state and returns it with its handlers, so the page
// only renders.
export function useCounter(initial = 0) {
  const [count, setCount] = useState(initial);
  const increment = useCallback(() => setCount((c) => c + 1), []);
  const reset = useCallback(() => setCount(initial), [initial]);
  return { count, increment, reset };
}
